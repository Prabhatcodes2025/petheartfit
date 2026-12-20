import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'

const dist=path.resolve('dist'),port=Number(process.env.PORT||4173)
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.xml':'application/xml; charset=utf-8','.txt':'text/plain; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.mp4':'video/mp4','.svg':'image/svg+xml'}
createServer(async(req,res)=>{try{
  const url=new URL(req.url||'/',`http://${req.headers.host||'localhost'}`),pathname=decodeURIComponent(url.pathname).replace(/\/+$/,'')||'/'
  if(pathname.includes('..'))throw new Error('unsafe path')
  let relative=pathname==='/'?'index.html':pathname.slice(1)
  if(!path.extname(relative))relative+=relative.startsWith('assets/')?'':'.html'
  let file=path.resolve(dist,relative)
  if(!file.startsWith(dist+path.sep)&&file!==dist)throw new Error('unsafe path')
  try{if(!(await stat(file)).isFile())throw new Error('not a file')}catch{file=path.join(dist,'404.html');res.statusCode=404}
  const body=await readFile(file);res.setHeader('Content-Type',types[path.extname(file).toLowerCase()]||'application/octet-stream');res.end(body)
}catch{res.statusCode=500;res.end('Internal Server Error')}}).listen(port,()=>console.log(`Prerendered site listening on http://localhost:${port}`))
