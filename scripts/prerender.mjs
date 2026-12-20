import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

const root=process.cwd(),dist=path.join(root,'dist')
const server=await import(pathToFileURL(path.join(root,'dist-ssr','entry-server.js')).href)
await server.preparePrerender()
const routes=server.getPublicRoutes()
const template=await readFile(path.join(dist,'index.html'),'utf8')
const escapeText=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const escapeAttr=value=>escapeText(value).replaceAll('"','&quot;')
const safeJson=value=>JSON.stringify(value).replaceAll('<','\\u003c')
const head=seo=>[
  `<title>${escapeText(seo.title)}</title>`,
  `<meta name="description" content="${escapeAttr(seo.description)}">`,
  `<meta name="robots" content="${escapeAttr(seo.robots)}">`,
  `<link rel="canonical" href="${escapeAttr(seo.canonical)}">`,
  `<meta property="og:type" content="${seo.ogType}">`,
  '<meta property="og:site_name" content="Pawrexio">',
  `<meta property="og:title" content="${escapeAttr(seo.ogTitle)}">`,
  `<meta property="og:description" content="${escapeAttr(seo.ogDescription)}">`,
  `<meta property="og:url" content="${escapeAttr(seo.canonical)}">`,
  `<meta property="og:image" content="${escapeAttr(seo.image)}">`,
  `<meta property="og:image:alt" content="${escapeAttr(seo.imageAlt)}">`,
  '<meta name="twitter:card" content="summary_large_image">',
  `<meta name="twitter:title" content="${escapeAttr(seo.title)}">`,
  `<meta name="twitter:description" content="${escapeAttr(seo.description)}">`,
  `<meta name="twitter:image" content="${escapeAttr(seo.image)}">`,
  `<script id="pawrexio-schema" type="application/ld+json">${safeJson(seo.schemas)}</script>`,
  '<script src="/assets/prerender-data.js"></script>'
].join('\n    ')
const outputName=route=>route==='/'?'index.html':`${route.slice(1)}.html`
const manifest=[]
let snapshot
for(const route of routes){
  const result=server.renderPage(route);snapshot=result.snapshot
  const html=template.replace('<!--app-head-->',head(result.seo)).replace('<!--app-html-->',result.appHtml)
  const output=path.join(dist,outputName(route));await mkdir(path.dirname(output),{recursive:true});await writeFile(output,html)
  manifest.push({route,file:outputName(route).replaceAll('\\','/'),...result.seo})
}
const notFound=server.renderPage('/404')
await writeFile(path.join(dist,'404.html'),template.replace('<!--app-head-->',head(notFound.seo)).replace('<!--app-html-->',notFound.appHtml))
await writeFile(path.join(dist,'assets','prerender-data.js'),`window.__PAWREXIO_DATA__=${safeJson(snapshot)};`)
await writeFile(path.join(dist,'seo-manifest.json'),JSON.stringify(manifest,null,2))
const postDates=new Map((snapshot.posts||[]).map(post=>[`/blog/${post.slug}`,post.date]))
const urls=manifest.filter(page=>page.indexable).map(page=>`  <url><loc>${escapeText(page.canonical)}</loc>${postDates.get(page.route)?`<lastmod>${escapeText(postDates.get(page.route))}</lastmod>`:''}</url>`).join('\n')
await writeFile(path.join(dist,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`)
console.log(`Prerendered ${manifest.length} public route files plus 404.html.`)
