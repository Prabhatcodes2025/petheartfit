import { readFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import path from 'node:path'

let server
if(!process.env.SEO_BASE_URL){
  server=spawn(process.execPath,['scripts/serve-prerendered.mjs'],{env:{...process.env,PORT:'4173'},stdio:['ignore','pipe','inherit']})
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Local production server did not start')),10000);server.stdout.on('data',chunk=>{if(String(chunk).includes('listening')){clearTimeout(timer);resolve()}});server.once('exit',code=>reject(new Error(`Local production server exited with ${code}`)))})
}
const base=(process.env.SEO_BASE_URL||'http://localhost:4173').replace(/\/$/,'')
const manifest=JSON.parse(await readFile(path.join(process.cwd(),'dist','seo-manifest.json'),'utf8'))
const failures=[]
for(const page of manifest){
  try{
    const response=await fetch(base+page.route,{redirect:'manual'}),html=await response.text()
    if(response.status!==200)failures.push(`${page.route}: HTTP ${response.status}`)
    if(!html.includes(`<title>${page.title.replaceAll('&','&amp;')}</title>`))failures.push(`${page.route}: raw response title mismatch`)
    if(!html.includes(`<link rel="canonical" href="${page.canonical}">`))failures.push(`${page.route}: raw response canonical mismatch`)
    if(!html.includes('<meta name="description"'))failures.push(`${page.route}: raw response has no description`)
    if(!html.includes('<h1'))failures.push(`${page.route}: raw response has no prerendered H1`)
  }catch(error){failures.push(`${page.route}: request failed (${error instanceof Error?error.message:'unknown error'})`)}
}
for(const resource of ['/robots.txt','/sitemap.xml']){const response=await fetch(base+resource);if(response.status!==200)failures.push(`${resource}: HTTP ${response.status}`)}
const missing=await fetch(base+'/definitely-not-a-real-page',{redirect:'manual'}),missingHtml=await missing.text()
if(missing.status!==404)failures.push(`invalid route: expected HTTP 404, received ${missing.status}`)
if(!missingHtml.includes('noindex,nofollow'))failures.push('invalid route: missing noindex response')
const leash=await (await fetch(base+'/services/leash-training-for-dogs')).text()
if(leash.includes('<title>PAWREXIO | Professional Pet Training</title>'))failures.push('leash-training raw response contains homepage title')
server?.kill()
if(failures.length){console.error(failures.join('\n'));process.exit(1)}
console.log(`Raw HTTP SEO checks passed for ${manifest.length} routes, robots.txt, sitemap.xml, and a genuine 404.`)
