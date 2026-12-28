import { trialEvents, trialMediaType, trialMetricsPath } from '../shared/trial-metrics';

interface Env {
  APP_URL: string;
  ENABLED: string;
  LIMITER: RateLimit;
  DB: D1Database;
}

export function jstDay(time: number) {
  return new Date(time + 9 * 3600000).toISOString().slice(0, 10);
}

const response = (status: number) =>
  new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });

// Bound the actual bytes even if Content-Length is missing. Only accept exact ASCII tokens.
async function readEvent(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return;
  let body = '';
  while (true) {
    const { value, done } = await reader.read();
    if (done) return trialEvents.find((event) => event === body);
    if (body.length + value.byteLength > 48) {
      void reader.cancel().catch(() => {});
      return;
    }
    body += String.fromCharCode(...value);
  }
}

export default {
  async fetch(request: Request, env: Env) {
    if (env.ENABLED !== 'true') return response(404);
    if (request.method !== 'POST') return response(405);
    if (request.url !== env.APP_URL + trialMetricsPath) return response(400);
    const day = jstDay(Date.now());
    const h = request.headers;
    const origin = h.get('Origin');
    // no-referrer can serialize the POST origin as null. Require browser-controlled
    // Fetch Metadata and a non-simple media type. Never grant a CORS preflight.
    if (
      h.get('Sec-Fetch-Site') !== 'same-origin' ||
      (origin !== env.APP_URL && origin !== 'null') ||
      h.has('Cookie') ||
      h.has('Authorization') ||
      h.has('Referer')
    )
      return response(403);
    if (h.get('Content-Type') !== trialMediaType || h.has('Content-Encoding')) return response(415);
    try {
      const event = await readEvent(request);
      if (!event) return response(400);
      if (!(await env.LIMITER.limit({ key: 'trial' })).success) return response(429);
      const [name, segment = ''] = event.split(':');
      await env.DB.prepare(
        `INSERT INTO trial_metrics(day,event,segment,total) VALUES (?,?,?,1)
        ON CONFLICT(day,event,segment) DO UPDATE SET total = total + 1`,
      )
        .bind(day, name, segment)
        .run();
      return response(204);
    } catch {
      return response(503);
    }
  },
  async scheduled({ scheduledTime }: Pick<ScheduledController, 'scheduledTime'>, env: Env) {
    // Keep today and the previous 89 JST dates, even while collection is disabled.
    await env.DB.prepare('DELETE FROM trial_metrics WHERE day < ?')
      .bind(jstDay(scheduledTime - 89 * 86400000))
      .run();
  },
};
