// Imported only by the scratch Worker entry created by scripts/e2e/runtime.ts.
// Keep the real URL validation, extraction, Workflow, D1 and R2 paths; replace
// only outbound HTTP/DNS. No request is sent to example.com or a DNS service.
const articleText =
  'URLから取得した記事です。保存と要約を分離し、失敗後も同じストックで再試行します。'.repeat(12);
const slideText = '公開Transcriptのテスト用本文です。ストックの詳細から確認します。';
const artifactText = 'Artifact Shareの埋め込みHTMLから取得した、スキル設計の資料本文です。'.repeat(
  8,
);
const speakerDeck = 'https://speakerdeck.com';
const artifactViewer = new URL('https://pufue2e123.artifactshare.link');
const artifactFrame = new URL('https://l-pufue2e123--v-7631.artifactshareusercontent.com');
const releases = new Map<string, { ready: Promise<void>; release: () => void }>();
function gate(key: string) {
  let entry = releases.get(key);
  if (!entry) {
    let release!: () => void;
    const ready = new Promise<void>((resolve) => {
      release = resolve;
    });
    entry = { ready, release };
    releases.set(key, entry);
  }
  return entry;
}

globalThis.fetch = async (input: RequestInfo | URL) => {
  const url = new URL(input instanceof Request ? input.url : String(input));
  if (
    url.origin === 'https://cloudflare-dns.com' &&
    url.pathname === '/dns-query' &&
    ['example.com', 'speakerdeck.com', artifactViewer.hostname, artifactFrame.hostname].includes(
      url.searchParams.get('name') ?? '',
    )
  ) {
    return Response.json({
      Status: 0,
      Answer: url.searchParams.get('type') === 'A' ? [{ type: 1, data: '93.184.215.14' }] : [],
    });
  }
  if (url.origin === 'https://example.com' && url.pathname === '/robots.txt') {
    return new Response('User-agent: *\nDisallow: /pufu-e2e/article?key=*&fail=true$');
  }
  const key = url.searchParams.get('key') ?? '';
  if (url.origin === artifactViewer.origin || url.origin === artifactFrame.origin) {
    if (url.pathname === '/robots.txt') return new Response(null, { status: 404 });
    if (url.pathname === '/' && /^[a-f0-9-]{36}$/.test(key)) {
      const html =
        url.origin === artifactViewer.origin
          ? `<main><iframe sandbox="allow-scripts" title="E2EのArtifact Share記事" data-src="${artifactFrame.origin}/?key=${key}&amp;__as_token=fixture"></iframe><p>14479 views</p></main>`
          : `<article><p>${artifactText}</p></article>`;
      return new Response(`<html><body>${html}</body></html>`, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }
  }
  if (url.origin === speakerDeck && url.pathname === '/robots.txt')
    return new Response(null, { status: 404 });
  if (
    url.origin === speakerDeck &&
    url.pathname === '/pufu-e2e/deck' &&
    /^[a-f0-9-]{36}$/.test(key)
  ) {
    const slides = Array.from(
      { length: 7 },
      (_, index) =>
        `<li><h3><a href="https://files.speakerdeck.com/presentations/0123456789abcdef0123456789abcdef/slide_${index}.jpg">${index + 1}枚目。${slideText}</a></h3></li>`,
    ).join('');
    return new Response(
      `<html lang="ja"><head><title>資料ページ</title></head><body><main><h1>E2EのSpeaker Deck資料</h1><div><p>${'Annual Pro sale. Create an account for more features. '.repeat(10)}</p></div><section><h2>Transcript</h2><span>7 slides</span><ol>${slides}</ol></section></main></body></html>`,
      { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    );
  }
  if (
    url.origin !== 'https://example.com' ||
    url.pathname !== '/pufu-e2e/article' ||
    !/^[a-f0-9-]{36}$/.test(key)
  ) {
    throw new Error('E2Eではfixture以外の外部取得を許可しません。');
  }
  if (url.searchParams.get('image') === 'true') {
    const bytes = Uint8Array.from(
      atob(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
      ),
      (c) => c.charCodeAt(0),
    );
    return new Response(bytes, { headers: { 'Content-Type': 'image/png' } });
  }
  if (url.searchParams.get('fail') === 'true')
    return new Response('Fixture unavailable', { status: 503 });
  if (url.searchParams.get('short') === 'true')
    return new Response('<html><body><article>取得できた短い本文です。</article></body></html>', {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  // The browser releases this after observing the actual extracting state.
  await gate(key).ready;
  const pageMetadata = `<!--${' '.repeat(2.25 * 1024 * 1024)}-->`;
  return new Response(
    `<html lang="ja"><head><title>E2EのURL記事</title><meta property="og:image" content="/pufu-e2e/article?key=${key}&amp;image=true">${pageMetadata}</head><body><article><h1>E2EのURL記事</h1><p>${articleText}</p></article></body></html>`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  );
};

export function handleArticleControl(request: Request): Response | undefined {
  const url = new URL(request.url);
  const match = url.pathname.match(/^\/api\/__e2e__\/articles\/([a-f0-9-]{36})\/release$/);
  if (!match) return;
  if (url.hostname !== '127.0.0.1' || request.method !== 'POST')
    return new Response(null, { status: 405 });
  gate(match[1]).release();
  return Response.json({ ok: true });
}
