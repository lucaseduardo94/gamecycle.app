// Keep the same Verda data handler for Workers and Pages.
import { onRequestGet } from './functions/api/verda.js';
import { onRequestGet as arkServers } from './functions/api/ark-servers.js';

export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname;
    const ark = path === '/api/ark-servers' || path === '/api/ark-servers/';
    if (!ark && path !== '/api/verda' && path !== '/api/verda/') {
      // Matching static assets are normally served before this handler.
      if (env.ASSETS) return env.ASSETS.fetch(request);
      return new Response('Not found', { status: 404 });
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    }
    const response = await (ark ? arkServers : onRequestGet)({
      request, env,
      waitUntil: task => ctx.waitUntil(task)
    });
    if (request.method === 'HEAD') {
      return new Response(null, { status: response.status, headers: response.headers });
    }
    return response;
  }
};
