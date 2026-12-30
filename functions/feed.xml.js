// RSS feed for /feed.xml (Pages Function, 25 Dec 2026).
// The denoriva-admin Worker has a /feed.xml route, but that route is not
// bound to denoriva.tech, so the live URL fell through to the homepage.
// This Pages Function serves the same feed from the same source:
// KV binding CONTENT, key "content" (same as functions/_middleware.js).
// Feed generation mirrors buildFeedXml() in admin-panel-v2/worker.js
// exactly: published articles with longArticle + seo.slug, newest first,
// max 50 items, title/link/description/pubDate/guid. On any KV or parse
// error it still returns a valid empty RSS channel (never homepage HTML,
// never a 500).
const SITE_URL = 'https://denoriva.tech';

function escHtml(s) {
  return String(s == null ? '' : s).replace(/&(?:amp;)?#x27;|&(?:amp;)?#39;/gi, "'").replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function isPublishedEntry(e) {
  return !e || !e.status || e.status === 'published';
}

function articleDate(a) {
  return ((a && a.date) || (a && a.scheduledAt) || '').toString().slice(0, 10);
}

function buildFeedXml(content) {
  const items = ((content && content.articles) || [])
    .filter(a => a && a.longArticle && a.seo && a.seo.slug && isPublishedEntry(a))
    .slice()
    .sort((x, y) => String(articleDate(y)).localeCompare(String(articleDate(x))))
    .slice(0, 50)
    .map(a => {
      const link = SITE_URL + '/articles/' + String(a.seo.slug).trim() + '/';
      const desc = (a.seo && a.seo.description) || a.excerpt || a.title || '';
      const d = new Date(articleDate(a) || Date.now());
      const pub = isNaN(d.getTime()) ? new Date().toUTCString() : d.toUTCString();
      return '<item><title>' + escHtml(a.title || 'Untitled') + '</title><link>' + escHtml(link) + '</link>' +
        '<description>' + escHtml(desc) + '</description><pubDate>' + pub + '</pubDate>' +
        '<guid isPermaLink="true">' + escHtml(link) + '</guid></item>';
    }).join('\n');
  return '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n<channel>\n' +
    '<title>Denoriva</title>\n<link>' + SITE_URL + '/</link>\n' +
    '<description>One science fact. Every day.</description>\n<language>en</language>\n' +
    '<atom:link href="' + SITE_URL + '/feed.xml" rel="self" type="application/rss+xml"/>\n' +
    items + '\n</channel>\n</rss>';
}

export async function onRequestGet(context) {
  let content = null;
  try {
    const raw = await context.env.CONTENT.get('content');
    content = raw ? JSON.parse(raw) : null;
  } catch (e) {
    content = null;
  }
  return new Response(buildFeedXml(content), {
    headers: {
      'content-type': 'application/rss+xml; charset=utf-8',
      'cache-control': 'public, max-age=3600'
    }
  });
}
export async function onRequestHead(context){const r=await onRequestGet(context);return new Response(null,{status:r.status,headers:r.headers});}
