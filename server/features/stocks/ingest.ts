import { Readability } from '@mozilla/readability';
import { parseHTML } from 'linkedom/worker';
import { isYouTubeUrl, youtubeUnavailableMessage } from '../../../shared/youtube';
import type { Env } from '../../env';
import {
  logArticleFetchFailure,
  logDiagnosticError,
  type ArticleFetchDetails,
  type ArticleFetchFailureReason,
} from '../../infrastructure/diagnostics';
import { limitedBytes } from '../../infrastructure/limited-bytes';
import { assertPublicDestination, validateUrl } from '../../infrastructure/security';
import { fetchXPost, xPostId } from '../integrations/x';
import { isArticlePage, nextArticlePage } from './article-pages';
import { isShortRetrievedText, minArticleTextLength } from './article-text';
import { pdfInsufficientTextMessage, pdfTooLargeMessage } from './pdf/errors';
import { parsePdf } from './pdf/pdf-client';
import {
  crawlerName,
  createRobotsGuard,
  RobotsError,
  robotsPath,
  type RobotsGuard,
} from './robots';
import {
  readSpeakerDeck,
  speakerDeckLists,
  speakerDeckPdfId,
  type SpeakerDeckPage,
} from './speaker-deck';

const MAX_TEXT_BYTES = 2 * 1024 * 1024;
const MAX_ARTICLE_HTML_BYTES = 3 * 1024 * 1024;
const TEXT_TOO_LARGE = 'ページが大きすぎます（上限2MB）。';
const ARTICLE_HTML_TOO_LARGE = 'ページが大きすぎます（上限3MB）。';
const ARTICLE_TIMEOUT = '記事取得の時間上限を超えました。';
const INVALID_REDIRECT = 'リダイレクトが多すぎるか、移動先が無効です。';
const INSUFFICIENT_TEXT =
  '記事本文を十分に取得できませんでした。ログインやアクセス制限が必要な可能性があります。';
const SPEAKER_DECK_PDF_UNAVAILABLE =
  '公開PDFを取得できませんでした。本文を補完して再試行してください。';

class ArticleFetchError extends Error {
  constructor(
    readonly reason: ArticleFetchFailureReason,
    message: string,
  ) {
    super(message);
  }
}

function articleFetchFailure(
  error: unknown,
  details: ArticleFetchDetails,
): {
  reason: ArticleFetchFailureReason;
  robots_http_status?: number;
} {
  try {
    if (error instanceof RobotsError)
      return { reason: error.reason, robots_http_status: error.httpStatus };
    if (error instanceof ArticleFetchError) return { reason: error.reason };
    const status = details.http_status;
    if (details.stage === 'fetch_x' && status !== undefined && (status < 200 || status >= 300))
      return { reason: 'http_error' };
    if (error instanceof Error) {
      if (error.name === 'TimeoutError') return { reason: 'timeout' };
      const message = error.message;
      if ([TEXT_TOO_LARGE, ARTICLE_HTML_TOO_LARGE, pdfTooLargeMessage].includes(message))
        return { reason: 'body_too_large' };
      if (details.stage === 'parse_pdf' && message === pdfInsufficientTextMessage)
        return { reason: 'insufficient_text' };
    }
  } catch {
    // A diagnostic must not replace the original exception.
  }
  return { reason: 'unexpected_error' };
}

function isHtmlContentType(contentType: string): boolean {
  return /^(?:text\/html|application\/xhtml\+xml)(?:\s*;|$)/i.test(contentType);
}

function articleContentType(contentType: string) {
  if (isHtmlContentType(contentType)) return 'html';
  if (/^application\/(pdf|octet-stream)(?:\s*;|$)/i.test(contentType)) return 'pdf';
  if (/^text\/plain(?:\s*;|$)/i.test(contentType)) return 'text';
  return 'unsupported';
}

export async function limitedText(response: Response): Promise<string> {
  return new TextDecoder().decode(await limitedBytes(response, MAX_TEXT_BYTES, TEXT_TOO_LARGE));
}

async function limitedArticleHtml(response: Response): Promise<string> {
  return new TextDecoder().decode(
    await limitedBytes(response, MAX_ARTICLE_HTML_BYTES, ARTICLE_HTML_TOO_LARGE),
  );
}
type ArticleContent = { title: string; text: string; ogImageUrl?: string };
type HtmlContent = ArticleContent & {
  speakerDeck?: SpeakerDeckPage;
  artifactShare?: { frame?: URL };
};

function readArtifactShareViewer(document: ReturnType<typeof parseHTML>['document'], url: URL) {
  const id = /^([a-z0-9]{10})\.artifactshare\.link$/.exec(url.hostname)?.[1];
  if (!id || url.protocol !== 'https:' || url.port || !['/', `/a/${id}`].includes(url.pathname))
    return;

  // Artifact Share publishes the frame URL in data-src before client hydration.
  for (const iframe of document.querySelectorAll('main iframe[sandbox]:not([srcdoc])')) {
    const source = iframe.getAttribute('src') || iframe.getAttribute('data-src');
    if (!source) continue;
    try {
      const frame = validateUrl(source);
      const frameId = /^l-([a-z0-9]{10})--v-(?:[a-f0-9]{2})+\.artifactshareusercontent\.com$/.exec(
        frame.hostname,
      )?.[1];
      if (frameId === id && frame.protocol === 'https:' && !frame.port)
        return { frame, title: iframe.getAttribute('title')?.trim().slice(0, 300) || url.hostname };
    } catch {
      // A malformed frame URL is not an article source.
    }
  }
  return { title: url.hostname };
}

export function extractHtml(html: string, url: string, initialDeck?: SpeakerDeckPage): HtmlContent {
  const { document } = parseHTML(html);
  let ogImageUrl: string | undefined;
  for (const selector of [
    'meta[property="og:image:secure_url"]',
    'meta[property="og:image"], meta[property="og:image:url"]',
    'meta[name="twitter:image"], meta[property="twitter:image"]',
  ]) {
    for (const meta of document.querySelectorAll(selector)) {
      const value = meta.getAttribute('content')?.trim();
      if (!value) continue;
      try {
        ogImageUrl = validateUrl(new URL(value, url).href).href;
        break;
      } catch {
        // Invalid preview metadata must not prevent article extraction.
      }
    }
    if (ogImageUrl) break;
  }
  const articleUrl = new URL(url);
  const viewer = readArtifactShareViewer(document, articleUrl);
  if (viewer)
    return {
      title: viewer.title,
      text: '',
      ...(ogImageUrl ? { ogImageUrl } : {}),
      artifactShare: { frame: viewer.frame },
    };
  const deck = readSpeakerDeck(
    document as unknown as Document,
    articleUrl,
    initialDeck,
    ogImageUrl,
  );
  if (deck) return { ...deck, ...(ogImageUrl ? { ogImageUrl } : {}) };
  const base = document.createElement('base');
  base.setAttribute('href', url);
  document.head.insertBefore(base, document.head.firstChild);
  const fallbackTitle = document.title || articleUrl.hostname;
  const parsed = new Readability(document as unknown as Document).parse();
  const text = (parsed?.textContent ?? document.querySelector('article, main')?.textContent ?? '')
    .replace(/[\t ]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return {
    title: (parsed?.title || fallbackTitle).trim().slice(0, 300),
    text,
    ...(ogImageUrl ? { ogImageUrl } : {}),
  };
}
async function renderHtml(
  env: Env,
  url: string,
  robots: RobotsGuard,
  deadline: number,
  details: ArticleFetchDetails,
  knownDeck: boolean,
): Promise<string> {
  if (!env.BROWSER)
    throw new ArticleFetchError(
      'browser_not_configured',
      '本文を取得できませんでした。JavaScript対応のBrowser Runを設定するか、別の公開URLをお試しください。',
    );
  const { launch } = await import('@cloudflare/playwright');
  const browser = await launch(env.BROWSER);
  const controller = new AbortController();
  let articleError: Error | undefined;
  try {
    const context = await browser.newContext({ serviceWorkers: 'block', acceptDownloads: false });
    const page = await context.newPage();
    // 自動リダイレクトも含め、ブラウザのHTTPアクセスをWorkersの検証付き取得で代行する。
    await context.route('**/*', async (route) => {
      const request = route.request();
      const isMainDocument = () => {
        if (request.resourceType() !== 'document') return false;
        try {
          return request.frame() === page.mainFrame();
        } catch {
          // A navigation can start before Playwright has created its frame.
          return false;
        }
      };
      try {
        if (
          request.method() !== 'GET' ||
          ['image', 'media', 'font', 'stylesheet'].includes(request.resourceType())
        ) {
          await route.abort();
          return;
        }
        const { response } = await fetchPublic(request.url(), {
          robots,
          deadline,
          signal: controller.signal,
          onResponseStatus: (status) => {
            if (!controller.signal.aborted && isMainDocument())
              details.browser_http_status = status;
          },
        });
        const contentType = response.headers.get('Content-Type') ?? 'text/plain';
        const body = await (isHtmlContentType(contentType) && isMainDocument()
          ? limitedArticleHtml(response)
          : limitedText(response));
        await route.fulfill({
          status: response.status,
          contentType,
          body,
        });
      } catch (error) {
        if (error instanceof RobotsError) {
          if (isMainDocument()) articleError = error;
          else if (!controller.signal.aborted) {
            const counter =
              error.reason === 'robots_disallowed'
                ? 'browser_robots_disallowed'
                : 'browser_robots_unavailable';
            details[counter] = (details[counter] ?? 0) + 1;
          }
        }
        if (error instanceof Error && error.message === ARTICLE_HTML_TOO_LARGE)
          articleError = error;
        await route.abort().catch(() => undefined);
      }
    });
    await context.routeWebSocket('**/*', (socket) => socket.close());
    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });
    if (response) details.browser_http_status ??= response.status();
    if (!response || !response.ok())
      throw new ArticleFetchError(
        response ? 'http_error' : 'browser_navigation_failed',
        '公開された本文を取得できませんでした。',
      );
    await page.locator('article, main, body').first().waitFor({ timeout: 5000 });
    await page
      .waitForFunction(
        knownDeck
          ? `Array.from(document.querySelectorAll(${JSON.stringify(speakerDeckLists)})).some(list => (list.textContent || '').trim().length >= ${minArticleTextLength})`
          : "(document.querySelector('article, main')?.textContent || '').length >= 200",
        null,
        { timeout: 5000 },
      )
      .catch(() => undefined);
    const html = await page.content();
    if (articleError) throw articleError;
    if (new TextEncoder().encode(html).byteLength > MAX_ARTICLE_HTML_BYTES)
      throw new Error(ARTICLE_HTML_TOO_LARGE);
    return html;
  } catch (error) {
    throw articleError ?? error;
  } finally {
    controller.abort();
    await browser.close();
  }
}
type FetchOptions = {
  guard?: (url: URL) => void;
  deadline?: number;
  accept?: string;
  robots?: RobotsGuard;
  signal?: AbortSignal;
  onResponseStatus?: (status: number) => void;
};

async function fetchValidated(
  value: string,
  {
    guard,
    deadline = Date.now() + 120000,
    accept = 'text/html,application/pdf,text/plain;q=0.8,application/octet-stream;q=0.5',
    robots,
    signal,
    onResponseStatus,
  }: FetchOptions,
): Promise<{ response: Response; url: URL }> {
  let url = validateUrl(value);
  const timeout = AbortSignal.timeout(Math.max(1, deadline - Date.now()));
  const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
  for (let redirects = 0; redirects <= 5; redirects++) {
    guard?.(url);
    if (Date.now() >= deadline) throw new ArticleFetchError('timeout', ARTICLE_TIMEOUT);
    if (isYouTubeUrl(url.href)) throw new Error(youtubeUnavailableMessage);
    requestSignal.throwIfAborted();
    await robots?.(url, deadline, requestSignal);
    requestSignal.throwIfAborted();
    await assertPublicDestination(url, fetch, requestSignal);
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new ArticleFetchError('timeout', ARTICLE_TIMEOUT);
    // アプリのCookieやBearerトークンは取得先に一切渡さない。
    const response = await fetch(url, {
      redirect: 'manual',
      headers: {
        'User-Agent': `${crawlerName}/0.1 (personal article bookmarks)`,
        Accept: accept,
      },
      signal: AbortSignal.any([requestSignal, AbortSignal.timeout(Math.min(20000, remaining))]),
    });
    onResponseStatus?.(response.status);
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('Location');
      await response.body?.cancel();
      if (!location || redirects === 5)
        throw new ArticleFetchError('redirect_failed', INVALID_REDIRECT);
      url = validateUrl(new URL(location, url).href);
      continue;
    }
    return { response, url };
  }
  throw new ArticleFetchError('redirect_failed', 'リダイレクトを完了できませんでした。');
}

async function fetchRobots(
  target: URL,
  deadline: number,
  signal: AbortSignal,
  onResponseStatus: (status: number) => void,
  guard?: (url: URL) => void,
): Promise<Response> {
  const targetPath = robotsPath(target);
  const { response } = await fetchValidated(`${target.origin}/robots.txt`, {
    deadline,
    signal,
    onResponseStatus,
    accept: 'text/plain, */*;q=0.1',
    guard: (url) => {
      guard?.(url);
      if (url.origin === target.origin && robotsPath(url) === targetPath)
        throw new Error('robots.txt redirects to the article URL');
    },
  });
  return response;
}

export function fetchPublic(
  value: string,
  { robots = createRobotsGuard(fetchRobots), ...options }: FetchOptions = {},
) {
  return fetchValidated(value, { ...options, robots });
}

export async function fetchArticle(
  env: Env,
  value: string,
  userId?: string,
  retainShortText?: (text: string) => Promise<void>,
): Promise<ArticleContent & { pages?: string[]; complete?: boolean }> {
  const details: ArticleFetchDetails = { stage: 'fetch' };
  let shortText: string | undefined;
  const rememberShortText = (text: string) => {
    if (text.length > 0) shortText = isShortRetrievedText(text) ? text : undefined;
  };
  try {
    return await retrieveArticle(env, value, userId, details, rememberShortText);
  } catch (error) {
    logArticleFetchFailure(details, articleFetchFailure(error, details), error);
    if (shortText !== undefined && retainShortText) {
      try {
        await retainShortText(shortText);
      } catch (persistenceError) {
        logDiagnosticError('article_short_text_save', persistenceError);
      }
    }
    throw error;
  }
}

async function retrieveArticle(
  env: Env,
  value: string,
  userId: string | undefined,
  details: ArticleFetchDetails,
  rememberShortText: (text: string) => void,
): Promise<ArticleContent & { pages?: string[]; complete?: boolean }> {
  const deadline = Date.now() + 60000;
  const postId = xPostId(validateUrl(value).href);
  const onResponseStatus = (status: number) => {
    details.http_status = status;
  };
  if (postId) {
    details.stage = 'fetch_x';
    if (!userId) throw new Error('Xの取得にはユーザー認証が必要です。');
    return fetchXPost(env, userId, postId, onResponseStatus);
  }
  const robots = createRobotsGuard(fetchRobots);
  const { response, url } = await fetchPublic(value, { deadline, robots, onResponseStatus });
  if (!response.ok)
    throw new ArticleFetchError(
      'http_error',
      `本文を取得できませんでした（HTTP ${response.status}）。ログインやアクセス制限が必要なページは保存URLのみ保持します。`,
    );
  const format = articleContentType(response.headers.get('Content-Type') ?? '');
  details.content_type = format;
  if (format === 'pdf') {
    details.stage = 'parse_pdf';
    return parsePdf(env, response, url, rememberShortText);
  }
  if (format === 'unsupported')
    throw new ArticleFetchError(
      'unsupported_content_type',
      '現在はHTML・テキスト・PDFの記事に対応しています。',
    );
  const isHtml = format === 'html';
  details.stage = 'read_body';
  let content = await (isHtml ? limitedArticleHtml(response) : limitedText(response));
  details.stage = isHtml ? 'extract_html' : 'read_body';
  let result: HtmlContent = isHtml
    ? extractHtml(content, url.href)
    : { title: url.hostname, text: content.trim() };
  details.initial_text_length = result.text.length;
  if (result.artifactShare) {
    const { frame } = result.artifactShare;
    if (frame) {
      const guard = (target: URL) => {
        if (target.origin !== frame.origin)
          throw new ArticleFetchError('redirect_failed', INVALID_REDIRECT);
      };
      details.stage = 'fetch_embedded_html';
      const { response: embedded, url: embeddedUrl } = await fetchPublic(frame.href, {
        deadline,
        robots: createRobotsGuard((target, time, signal, status) =>
          fetchRobots(target, time, signal, status, guard),
        ),
        guard,
        onResponseStatus: (status) => {
          details.embedded_html_http_status = status;
        },
      });
      if (!embedded.ok || !isHtmlContentType(embedded.headers.get('Content-Type') ?? '')) {
        await embedded.body?.cancel();
        throw new ArticleFetchError(
          embedded.ok ? 'unsupported_content_type' : 'http_error',
          INSUFFICIENT_TEXT,
        );
      }
      const extracted = extractHtml(await limitedArticleHtml(embedded), embeddedUrl.href);
      const title = result.title === url.hostname ? extracted.title : result.title;
      result = { ...result, title, text: extracted.text };
      details.initial_text_length = result.text.length;
      rememberShortText(result.text);
    }
  } else if (result.text.length < minArticleTextLength) {
    rememberShortText(result.text);
    if (!result.speakerDeck || env.BROWSER) {
      try {
        details.stage = 'render';
        content = await renderHtml(
          env,
          url.href,
          robots,
          deadline,
          details,
          result.speakerDeck !== undefined,
        );
        details.stage = 'extract_rendered_html';
        const rendered = extractHtml(content, url.href, result.speakerDeck);
        details.rendered_text_length = rendered.text.length;
        rememberShortText(rendered.text);
        result = { ...rendered, ogImageUrl: rendered.ogImageUrl ?? result.ogImageUrl };
      } catch (error) {
        if (!result.speakerDeck?.pdfUrl || error instanceof RobotsError) throw error;
      }
    }
    const { pdfUrl, presentationId } = result.speakerDeck ?? {};
    if (result.text.length < minArticleTextLength && pdfUrl && presentationId) {
      details.stage = 'fetch_linked_pdf';
      const { response: pdf, url: pdfSourceUrl } = await fetchPublic(pdfUrl.href, {
        deadline,
        robots,
        guard: (target) => {
          if (speakerDeckPdfId(target) !== presentationId)
            throw new ArticleFetchError('redirect_failed', SPEAKER_DECK_PDF_UNAVAILABLE);
        },
        onResponseStatus: (status) => {
          details.linked_pdf_http_status = status;
        },
      });
      if (!pdf.ok || articleContentType(pdf.headers.get('Content-Type') ?? '') !== 'pdf') {
        await pdf.body?.cancel();
        throw new ArticleFetchError(
          pdf.ok ? 'unsupported_content_type' : 'http_error',
          SPEAKER_DECK_PDF_UNAVAILABLE,
        );
      }
      details.stage = 'parse_pdf';
      const { text } = await parsePdf(env, pdf, pdfSourceUrl, rememberShortText);
      return {
        title: result.title,
        text,
        ...(result.ogImageUrl ? { ogImageUrl: result.ogImageUrl } : {}),
      };
    }
  }
  if (result.text.length < minArticleTextLength)
    throw new ArticleFetchError(
      'insufficient_text',
      result.speakerDeck
        ? 'Speaker Deckの資料本文を十分に取得できませんでした。本文を補完して再試行してください。'
        : INSUFFICIENT_TEXT,
    );
  if (result.text.length > 120000)
    throw new ArticleFetchError(
      'text_too_long',
      '本文が長すぎます（上限12万文字）。URLは保存されています。',
    );
  if (result.speakerDeck || result.artifactShare) {
    const { title, text, ogImageUrl } = result;
    return { title, text, ...(ogImageUrl ? { ogImageUrl } : {}) };
  }
  if (!isHtml) return result;
  let next = nextArticlePage(content, url);
  if (!next) return result;
  const pages = [url.href];
  const seen = new Set(pages);
  let complete = true;
  while (next) {
    try {
      if (pages.length >= 5) throw new Error('ページ数上限');
      const guard = (candidate: URL) => {
        if (!isArticlePage(candidate, url) || seen.has(candidate.href))
          throw new Error('同一記事の未取得ページではありません。');
      };
      const page = await fetchPublic(next, { guard, deadline, robots });
      if (!page.response.ok || !isHtmlContentType(page.response.headers.get('Content-Type') ?? ''))
        throw new Error('続きの本文を取得できませんでした。');
      const html = await limitedArticleHtml(page.response);
      const extracted = extractHtml(html, page.url.href);
      if (extracted.text.length < 200 || result.text.length + extracted.text.length + 2 > 120000)
        throw new Error('続きの本文の長さが取得条件を満たしません。');
      pages.push(page.url.href);
      seen.add(page.url.href);
      result = { ...result, text: `${result.text}\n\n${extracted.text}` };
      next = nextArticlePage(html, page.url);
    } catch {
      complete = false;
      break;
    }
  }
  return { ...result, pages, complete };
}
