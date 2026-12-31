// Homepage today-fact injection (Option A, 13 Dec 2026): this Pages
// Function serves "/" by taking the static homepage from context.next()
// and injecting the admin-panel todayFact (KV binding CONTENT, key
// "content") into #todayFact + meta descriptions at the edge, so the
// static fallback in index.html never needs daily edits. Mirrors
// homepageWithFact() in admin-panel-v2/worker.js. Category mapping
// replicates mapTag()/nm() in index.html exactly. Any error, KV failure,
// missing or unpublished fact serves the static HTML unmodified (never a
// 500). The response is stored in the Cache API with s-maxage=300, so KV
// is read at most once per colo per 300s.
const FACT_TAG_MAP = { 'astronomy': 'space', 'biology': 'animals', 'earth-science': 'earth', 'technology': 'tech', 'history': 'earth', 'physics': 'space' };
const FACT_TAG_NAMES = { astronomy: 'Astronomy', biology: 'Biology', 'earth-science': 'Earth Science', technology: 'Technology', history: 'History', physics: 'Physics', space: 'Space', ocean: 'Ocean', body: 'Body', animals: 'Animals', earth: 'Earth', tech: 'Tech' };

function escHtml(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function isPublishedEntry(e) {
  return !e || !e.status || e.status === 'published';
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.pathname !== '/') {
    return context.next();
  }
  const cache = caches.default;
  try {
    const cacheKey = new Request(url.origin + '/?dnv=20261231bs', request);
    const hit = await cache.match(cacheKey);
    if (hit) return hit;
  } catch (e) { /* cache unavailable: fall through to origin */ }

  const response = await context.next();
  const contentType = response.headers.get('content-type') || '';
  if (!response.ok || contentType.indexOf('text/html') === -1) {
    return response;
  }
  const fallback = response.clone();
  try {
    let fact = null;
    try {
      const raw = await env.CONTENT.get('content');
      const obj = raw ? JSON.parse(raw) : null;
      const f = obj && obj.todayFact;
      if (f && f.title && isPublishedEntry(f)) fact = f;
    } catch (e) { fact = null; }
    // Preserve origin headers (CSP/HSTS/etc. from _headers); override
    // only cache-control so the injected fact refreshes within 300s.
    const headers = new Headers(response.headers);
    headers.set('cache-control', 'public, max-age=0, must-revalidate');
    if (!fact) {
      const plain = new Response(response.body, { status: 200, headers });
      context.waitUntil(cache.put(cacheKey, plain.clone()).catch(() => {}));
      return plain;
    }
    const tag = FACT_TAG_MAP[fact.category || 'space'] || (fact.category || 'space');
    const name = FACT_TAG_NAMES[String(fact.category || '').toLowerCase()] || FACT_TAG_NAMES[tag] || tag;
    const inner = '<span class="badge s-' + escHtml(tag) + '">Today’s fact · ' + escHtml(name) + '</span>' +
      (fact.series ? '<span class="badge series">' + escHtml(fact.series) + '</span>' : '') +
      '<b>' + escHtml(fact.title) + '</b><small>' + escHtml(fact.text || '') + '</small>';
    let desc = String(fact.title) + ' — ' + String(fact.text || '');
    if (desc.length > 200) desc = desc.slice(0, 197).replace(/\s+\S*$/, '') + '…';
    const setDesc = { element(el) { el.setAttribute('content', desc); } };
    const transformed = new HTMLRewriter()
      .on('#todayFact', { element(el) { el.setInnerContent(inner, { html: true }); } })
      .on('meta[name="description"]', setDesc)
      .on('meta[property="og:description"]', setDesc)
      .on('meta[name="twitter:description"]', setDesc)
      .transform(response);
    const final = new Response(transformed.body, { status: 200, headers });
    context.waitUntil(cache.put(cacheKey, final.clone()).catch(() => {}));
    return final;
  } catch (e) {
    return fallback;
  }
}
