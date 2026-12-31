// The worker of the Pages project morocco3d, for the old address morocco3d.pages.dev: it forwards the pages to rabat3d.com.
// A map that is still open there keeps loading its parts from the same place.
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if ((req.method === 'GET' || req.method === 'HEAD') && ['/', '/index.html', '/stats'].includes(url.pathname)) {
      const to = new URL(url.pathname + url.search, 'https://rabat3d.com'), seen = /(?:^|;\s*)rs=([\w-]+)/.exec(req.headers.get('cookie') || '')?.[1]; to.searchParams.delete('k');
      if (url.pathname === '/stats' && seen && !to.searchParams.has('s')) to.searchParams.set('s', seen);
      return new Response(null, { status: 302, headers: { location: to.href, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });
    }
    return env.SITE.fetch(req);
  },
};
