import { access, readFile } from 'node:fs/promises'
import path from 'node:path'

const dist=path.join(process.cwd(),'dist')
const manifest=JSON.parse(await readFile(path.join(dist,'seo-manifest.json'),'utf8'))
const failures=[]
const routeSet=new Set(manifest.map(page=>page.route))
const one=(html,re,label,route)=>{const matches=[...html.matchAll(re)];if(matches.length!==1)failures.push(`${route}: expected one ${label}, found ${matches.length}`);return matches[0]?.[1]||''}
const titles=new Map(),descriptions=new Map()
for(const page of manifest){
  const html=await readFile(path.join(dist,page.file),'utf8')
  const title=one(html,/<title>([\s\S]*?)<\/title>/gi,'title',page.route)
  const description=one(html,/<meta\s+name="description"\s+content="([^"]*)"\s*\/?>/gi,'meta description',page.route)
  const canonical=one(html,/<link\s+rel="canonical"\s+href="([^"]*)"\s*\/?>/gi,'canonical',page.route)
  one(html,/<meta\s+name="robots"\s+content="([^"]*)"\s*\/?>/gi,'robots meta',page.route)
  for(const property of ['og:title','og:description','og:url','og:image'])one(html,new RegExp(`<meta\\s+property="${property}"\\s+content="([^"]*)"\\s*\\/?>`,'gi'),property,page.route)
  for(const name of ['twitter:card','twitter:title','twitter:description','twitter:image'])one(html,new RegExp(`<meta\\s+name="${name}"\\s+content="([^"]*)"\\s*\\/?>`,'gi'),name,page.route)
  const h1Count=[...html.matchAll(/<h1(?:\s|>)/gi)].length
  if(h1Count!==1)failures.push(`${page.route}: expected one H1, found ${h1Count}`)
  for(const image of html.matchAll(/<img\b[^>]*>/gi))if(!/\salt=(?:"[^"]*"|'[^']*')/i.test(image[0]))failures.push(`${page.route}: image is missing alt text`)
  const schema=one(html,/<script\s+id="pawrexio-schema"\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi,'JSON-LD block',page.route)
  try{JSON.parse(schema)}catch{failures.push(`${page.route}: invalid JSON-LD`)}
  for(const match of html.matchAll(/\s(?:href|src)="(\/[^"]*)"/gi)){
    const target=match[1].split(/[?#]/,1)[0].replace(/\/+$/,'')||'/'
    if(target.startsWith('/assets/')){try{await access(path.join(dist,target.slice(1)))}catch{failures.push(`${page.route}: missing asset ${target}`)}}
    else if(!routeSet.has(target)&&!['/robots.txt','/sitemap.xml'].includes(target))failures.push(`${page.route}: broken internal link ${target}`)
  }
  if(title!==page.title.replaceAll('&','&amp;'))failures.push(`${page.route}: title differs from manifest`)
  if(canonical!==page.canonical)failures.push(`${page.route}: incorrect canonical ${canonical}`)
  if(!page.indexable)failures.push(`${page.route}: public manifest unexpectedly contains a noindex page`)
  const titleKey=title.toLowerCase(),descriptionKey=description.toLowerCase()
  if(titles.has(titleKey))failures.push(`${page.route}: duplicate title also used by ${titles.get(titleKey)}`);else titles.set(titleKey,page.route)
  if(descriptions.has(descriptionKey))failures.push(`${page.route}: duplicate description also used by ${descriptions.get(descriptionKey)}`);else descriptions.set(descriptionKey,page.route)
}
const leash=manifest.find(page=>page.route==='/services/leash-training-for-dogs')
if(!leash)failures.push('Missing leash-training regression route')
else if(leash.canonical!=='https://www.pawrexio.in/services/leash-training-for-dogs'||leash.title==='PAWREXIO | Professional Pet Training')failures.push('Leash-training route regressed to homepage metadata')
const locations=manifest.find(page=>page.route==='/locations')
if(!locations)failures.push('Missing Locations listing regression route')
else if(locations.canonical!=='https://www.pawrexio.in/locations')failures.push('Locations listing has an incorrect canonical URL')
const sitemap=await readFile(path.join(dist,'sitemap.xml'),'utf8')
for(const page of manifest)if(page.indexable&&!sitemap.includes(`<loc>${page.canonical}</loc>`))failures.push(`${page.route}: missing from sitemap`)
const notFound=await readFile(path.join(dist,'404.html'),'utf8')
if(!/name="robots" content="noindex,nofollow"/.test(notFound))failures.push('404 page is not noindex')
if(failures.length){console.error(failures.join('\n'));process.exit(1)}
console.log(`SEO regression checks passed for ${manifest.length} public routes plus the 404 page.`)
