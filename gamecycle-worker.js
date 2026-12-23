// Keep the same Verda data handler for Workers and Pages.
import { onRequestGet } from './functions/api/verda.js';
import { onRequestGet as arkServers } from './functions/api/ark-servers.js';
import { onRequestGet as arkHistory, collect as collectHistory } from './functions/api/ark-history.js';

import { onRequestGet as arkNews, refresh as refreshNews, CRON } from './functions/api/ark-news.js';

export default {
  async scheduled(event, env, ctx) {
    if (event.cron === CRON) { ctx.waitUntil(refreshNews(env)); return; }
    // Analytics remains separately gated; no analytics cron configured.
    ctx.waitUntil(collectHistory(env,event.scheduledTime));
  },
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname;
    const ark = path === '/api/ark-servers' || path === '/api/ark-servers/';
    const history = path === '/api/ark-history' || path === '/api/ark-history/';
    const news = path === '/api/ark-news' || path === '/api/ark-news/';
    if (!news && !ark && !history && path !== '/api/verda' && path !== '/api/verda/') {
      // Matching static assets are normally served before this handler.
      if (env.ASSETS) return env.ASSETS.fetch(request);
      return new Response('Not found', { status: 404 });
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    }
    const response = await (news ? arkNews : history ? arkHistory : ark ? arkServers : onRequestGet)({
      request, env,
      waitUntil: task => ctx.waitUntil(task)
    });
    if (request.method === 'HEAD') {
      return new Response(null, { status: response.status, headers: response.headers });
    }
    return response;
  }
};
