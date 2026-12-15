// IBC News — static SEO build.
// Reads data/articles.json and writes, for every article:
//   news/<slug>.html  (full HTML article, meta tags, NewsArticle/VideoObject JSON-LD)
// plus news/index.html (crawlable archive), sitemap.xml, news-sitemap.xml and feed.xml.
// Usage: node tools/build.mjs            (build only)
//        INDEXNOW_KEY=... node tools/build.mjs --ping   (build, then notify IndexNow about changed URLs)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'https://ibcnews.online';
const YT_CHANNEL = 'https://www.youtube.com/channel/UCs1zRM6LxU3wNqW4vMB0LdQ';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const write = (p, s) => { fs.mkdirSync(path.dirname(path.join(ROOT, p)), { recursive: true }); fs.writeFileSync(path.join(ROOT, p), s); };
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_-]+/g, '-').slice(0, 80);
const day = (iso) => (iso || new Date().toISOString()).slice(0, 10);
const FAVICON = `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect fill='%23D32F2F' rx='12' width='100' height='100'/><text x='50' y='68' font-size='40' font-weight='900' fill='white' text-anchor='middle' font-family='Arial'>IBC</text></svg>`;

const articles = JSON.parse(read('data/articles.json'))
  .filter((a) => a && a.title && a.content && a.index !== false)
  .map((a) => ({ ...a, slug: a.slug || slugify(a.title), publishedAt: a.publishedAt || new Date().toISOString() }))
  .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

const head = (o) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(o.title)}</title>
  <meta name="description" content="${esc(o.description)}">
  ${o.keywords ? `<meta name="keywords" content="${esc(o.keywords)}">` : ''}
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  <link rel="canonical" href="${o.url}">
  <link rel="alternate" type="application/rss+xml" title="IBC News Online" href="${SITE}/feed.xml">
  <meta property="og:site_name" content="IBC News Online">
  <meta property="og:type" content="${o.ogType || 'website'}">
  <meta property="og:title" content="${esc(o.title)}">
  <meta property="og:description" content="${esc(o.description)}">
  <meta property="og:url" content="${o.url}">
  ${o.image ? `<meta property="og:image" content="${esc(o.image)}">` : ''}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(o.title)}">
  <meta name="twitter:description" content="${esc(o.description)}">
  ${o.image ? `<meta name="twitter:image" content="${esc(o.image)}">` : ''}
  ${o.extra || ''}
  <link rel="stylesheet" href="../css/style.css?v=6">
  <link rel="icon" type="image/svg+xml" href="${FAVICON}">
  ${o.ld ? `<script type="application/ld+json">${JSON.stringify(o.ld).replace(/</g, '\\u003c')}</script>` : ''}
  <style>
    .seo-wrap{max-width:860px;margin:32px auto;padding:0 20px;line-height:1.75;font-size:18px}
    .seo-wrap h1{font-size:34px;line-height:1.25;margin:10px 0 14px}
    .seo-wrap .kicker{color:#D32F2F;font-weight:700;letter-spacing:.06em;text-transform:uppercase;font-size:13px}
    .seo-wrap .meta{color:#777;font-size:14px;margin-bottom:22px}
    .seo-wrap .video{position:relative;padding-top:56.25%;margin:20px 0 28px;background:#000}
    .seo-wrap .video iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
    .seo-wrap p{margin:0 0 18px}
    .seo-wrap .note{background:rgba(211,47,47,.07);border-left:4px solid #D32F2F;padding:12px 16px;font-size:15px}
    .seo-list a{font-weight:700;font-size:20px}.seo-list li{margin:0 0 22px;list-style:none}
  </style>
</head>
<body>
  <header class="main-header"><div class="container"><div class="header-content">
    <a href="../index.html" class="logo">IBC<span class="logo-highlight">NEWS</span><span class="logo-sub">Your Trusted Source</span></a>
  </div></div></header>
  <main class="seo-wrap">`;

const foot = `
  </main>
  <footer class="main-footer"><div class="container"><p style="padding:24px 0;text-align:center">
    © ${new Date().getFullYear()} IBC News Online • <a href="../index.html">Home</a> • <a href="index.html">All stories</a> •
    <a href="${YT_CHANNEL}" target="_blank" rel="noopener">YouTube</a></p></div></footer>
</body>
</html>
`;

const pubOrg = { '@type': 'NewsMediaOrganization', name: 'IBC News Online', url: SITE, sameAs: [YT_CHANNEL],
  logo: { '@type': 'ImageObject', url: `${SITE}/images/ibc-news-logo.png` } };

for (const a of articles) {
  const url = `${SITE}/news/${a.slug}.html`;
  const kw = (a.keywords || []).join(', ');
  const ld = [{
    '@context': 'https://schema.org', '@type': 'NewsArticle', headline: a.title.slice(0, 110), description: a.description,
    image: a.image ? [a.image] : undefined, datePublished: a.publishedAt, dateModified: a.modifiedAt || a.publishedAt,
    author: { '@type': 'Organization', name: a.author || 'IBC News Desk', url: SITE }, publisher: pubOrg,
    mainEntityOfPage: url, keywords: kw || undefined, articleSection: a.category || undefined,
  }, {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
      { '@type': 'ListItem', position: 2, name: 'News', item: `${SITE}/news/` },
      { '@type': 'ListItem', position: 3, name: a.title, item: url }],
  }];
  if (a.youtubeId) ld.push({
    '@context': 'https://schema.org', '@type': 'VideoObject', name: a.title, description: a.description,
    thumbnailUrl: [a.image || `https://i.ytimg.com/vi/${a.youtubeId}/maxresdefault.jpg`], uploadDate: a.publishedAt,
    duration: a.durationSec ? `PT${Math.floor(a.durationSec / 60)}M${a.durationSec % 60}S` : undefined,
    embedUrl: `https://www.youtube.com/embed/${a.youtubeId}`, contentUrl: `https://www.youtube.com/watch?v=${a.youtubeId}`,
    publisher: pubOrg,
  });
  const extra = [`<meta property="article:published_time" content="${a.publishedAt}">`,
    a.category ? `<meta property="article:section" content="${esc(a.category)}">` : '',
    ...(a.keywords || []).slice(0, 6).map((k) => `<meta property="article:tag" content="${esc(k)}">`)].join('\n  ');
  const html = head({ title: `${a.title} | IBC News`, description: a.description, keywords: kw, url, image: a.image,
    ogType: 'article', extra, ld }) + `
    <nav class="meta"><a href="../index.html">Home</a> › <a href="index.html">News</a> › ${esc(a.category || 'Story')}</nav>
    <article>
      <div class="kicker">${esc(a.category || 'News')}</div>
      <h1>${esc(a.title)}</h1>
      <div class="meta">By ${esc(a.author || 'IBC News Desk')} • <time datetime="${a.publishedAt}">${new Date(a.publishedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</time></div>
      <p><strong>${esc(a.description)}</strong></p>
      ${a.youtubeId ? `<div class="video"><iframe src="https://www.youtube.com/embed/${a.youtubeId}" title="${esc(a.title)}" loading="lazy" allowfullscreen allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe></div>` : ''}
      ${a.content}
      ${a.note ? `<p class="note">${esc(a.note)}</p>` : ''}
    </article>` + foot;
  write(`news/${a.slug}.html`, html);
}

// archive hub (lets crawlers reach every story without JavaScript)
write('news/index.html', head({ title: 'All stories | IBC News Online', description: 'Every story published by IBC News Online: investigations, explainers and news.',
  url: `${SITE}/news/`, ld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'IBC News stories', url: `${SITE}/news/` } }) + `
    <h1>All stories</h1>
    <ul class="seo-list">
${articles.map((a) => `      <li><a href="${a.slug}.html">${esc(a.title)}</a><br><span class="meta">${day(a.publishedAt)} • ${esc(a.category || '')}</span><br>${esc(a.description)}</li>`).join('\n')}
    </ul>` + foot);

// sitemaps + RSS
const urls = [
  { loc: `${SITE}/`, pri: '1.0', freq: 'hourly' },
  { loc: `${SITE}/news/`, pri: '0.8', freq: 'hourly', mod: articles[0]?.modifiedAt || articles[0]?.publishedAt },
  ...articles.map((a) => ({ loc: `${SITE}/news/${a.slug}.html`, pri: '0.9', freq: 'weekly', mod: a.modifiedAt || a.publishedAt, a })),
  { loc: `${SITE}/page.html?p=about`, pri: '0.4' }, { loc: `${SITE}/page.html?p=contact`, pri: '0.3' },
];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${urls.map((u) => `  <url><loc>${esc(u.loc)}</loc>${u.mod ? `<lastmod>${day(u.mod)}</lastmod>` : ''}${u.freq ? `<changefreq>${u.freq}</changefreq>` : ''}<priority>${u.pri}</priority>${u.a && u.a.youtubeId ? `
    <video:video><video:thumbnail_loc>${esc(u.a.image || `https://i.ytimg.com/vi/${u.a.youtubeId}/maxresdefault.jpg`)}</video:thumbnail_loc><video:title>${esc(u.a.title)}</video:title><video:description>${esc(u.a.description)}</video:description><video:player_loc>https://www.youtube.com/embed/${u.a.youtubeId}</video:player_loc>${u.a.durationSec ? `<video:duration>${u.a.durationSec}</video:duration>` : ''}</video:video>` : ''}</url>`).join('\n')}
</urlset>
`);
const recent = articles.filter((a) => Date.now() - Date.parse(a.publishedAt) < 2 * 86400e3);
write('news-sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${recent.map((a) => `  <url><loc>${SITE}/news/${a.slug}.html</loc><news:news><news:publication><news:name>IBC News Online</news:name><news:language>en</news:language></news:publication><news:publication_date>${a.publishedAt}</news:publication_date><news:title>${esc(a.title)}</news:title></news:news></url>`).join('\n')}
</urlset>
`);
write('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>IBC News Online</title><link>${SITE}/</link><description>Investigations, explainers and news from IBC News Online.</description><language>en</language>
${articles.slice(0, 50).map((a) => `<item><title>${esc(a.title)}</title><link>${SITE}/news/${a.slug}.html</link><guid>${SITE}/news/${a.slug}.html</guid><pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate><description>${esc(a.description)}</description></item>`).join('\n')}
</channel></rss>
`);
console.log(`built ${articles.length} article page(s), news/index.html, sitemap.xml, news-sitemap.xml, feed.xml`);

// IndexNow (Bing, Yandex, Seznam...). Google reads the sitemap via Search Console.
if (process.argv.includes('--ping') && process.env.INDEXNOW_KEY) {
  const list = [`${SITE}/`, `${SITE}/news/`, ...articles.map((a) => `${SITE}/news/${a.slug}.html`)];
  const res = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: 'ibcnews.online', key: process.env.INDEXNOW_KEY, keyLocation: `${SITE}/${process.env.INDEXNOW_KEY}.txt`, urlList: list }) });
  console.log('IndexNow:', res.status);
}
