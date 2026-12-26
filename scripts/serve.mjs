// Local static preview. Only regular files in the build manifest are served.
import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {stat,readdir} from 'node:fs/promises'
import {pipeline} from 'node:stream/promises'
import {fileURLToPath} from 'node:url'
import {relative,join,resolve,extname,sep} from 'node:path'
import {execFile} from 'node:child_process'

const types={
  '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8','.txt':'text/plain; charset=utf-8',
  '.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp',
  '.mp3':'audio/mpeg','.jpg':'image/jpeg','.woff':'font/woff','.woff2':'font/woff2','.xml':'application/xml',
}
const root=fileURLToPath(new URL('../dist/',import.meta.url))

export function encoding(header=''){
  const values=new Map(header.toLowerCase().split(',').map(token=>{
    const [codec,option]=token.trim().split(/\s*;\s*/)
    const q=option?.startsWith('q=')?Number(option.slice(2)):1
    return [codec,Number.isFinite(q)?q:0]
  }))
  const br=values.get('br')??values.get('*')??0
  const gzip=values.get('gzip')??values.get('*')??0
  return br>=gzip&&br>0?'.br':gzip>0?'.gz':''
}

export async function preview({log=false}={}){
  const files=new Map()
  for(const entry of await readdir(root,{withFileTypes:true,recursive:true})){
    if(!entry.isFile())continue
    const file=join(entry.parentPath,entry.name)
    const statInfo=await stat(file)
    const url='/'+relative(root,file).split(sep).join('/')
    files.set(url,{file,size:statInfo.size,etag:'"'+statInfo.size+'-'+Math.round(statInfo.mtimeMs)+'"'})
  }
  if(!files.has('/404.html')||!files.has('/index.html'))throw Error('Missing pages. Run npm run build first.')
  const latencies=[]
  const server=createServer(async(req,res)=>{
    const started=performance.now()
    if(log)res.on('finish',()=>{
      const ms=Number((performance.now()-started).toFixed(2))
      latencies.push(ms)
      if(latencies.length>200)latencies.shift()
      const p95=latencies.toSorted((a,b)=>a-b)[Math.ceil(.95*latencies.length)-1]
      console.log(JSON.stringify({event:'static_response',status:res.statusCode,duration_ms:ms,p95_ms:p95}))
    })
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Referrer-Policy','strict-origin-when-cross-origin')
    res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()')
    res.setHeader('Content-Security-Policy',"default-src 'self'; base-uri 'none'; object-src 'none'; img-src 'self' data: blob:; font-src 'self' data:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'self' mailto:")
    if(req.method!=='GET'&&req.method!=='HEAD'){
      res.writeHead(405,{Allow:'GET, HEAD'});res.end();return
    }
    let url
    try{url=decodeURIComponent(req.url.split('?')[0]).replace(/\/+$/,'')}
    catch{res.writeHead(400);res.end();return}
    if(files.has(url+'/index.html'))url+='/index.html'
    if(!files.has(url)||!Object.hasOwn(types,extname(url))){url='/404.html';res.statusCode=404}
    const requested=encoding(req.headers['accept-encoding'])
    const compressed=requested&&files.has(url+requested)?requested:''
    const item=files.get(url+compressed)
    if(compressed)res.setHeader('Content-Encoding',compressed==='.br'?'br':'gzip')
    res.setHeader('Vary','Accept-Encoding')
    res.setHeader('ETag',item.etag)
    res.setHeader('Content-Type',types[extname(url)])
    res.setHeader('Cache-Control',url.startsWith('/assets/')?'public, max-age=31536000, immutable':
      (url.endsWith('.webp')||url.endsWith('.mp3'))?'public, max-age=86400':'no-cache')
    if(req.headers['if-none-match']===item.etag&&res.statusCode===200){
      res.statusCode=304;res.end();return
    }
    let start=0,end=item.size-1
    if(url.endsWith('.mp3')){
      res.setHeader('Accept-Ranges','bytes')
      const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'')
      if(req.method==='GET'&&range&&(range[1]||range[2])){
        start=range[1]?Number(range[1]):Math.max(0,item.size-Number(range[2]))
        if(range[1]&&range[2])end=Math.min(end,Number(range[2]))
        if(start>end){
          res.writeHead(416,{'Content-Range':'bytes */'+item.size})
          res.end()
          return
        }
        res.statusCode=206
        res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+item.size)
      }
    }
    res.setHeader('Content-Length',end-start+1)
    if(req.method==='HEAD'){res.end();return}
    try{await pipeline(createReadStream(item.file,{start,end}),res)}
    catch{if(!res.destroyed)res.destroy()}
  })
  server.headersTimeout=10000
  server.requestTimeout=15000
  server.keepAliveTimeout=5000
  return server
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const server=await preview({log:process.env.DR_LOG==='1'})
  let port=Number(process.env.PORT||4180)
  server.on('error',error=>{
    if(error.code==='EADDRINUSE'&&process.argv.includes('--open')){port=0;server.listen(port,'127.0.0.1')}
    else{console.error(error.message);process.exitCode=1}
  })
  server.on('listening',()=>{
    const url='http://127.0.0.1:'+server.address().port+'/'
    console.log('Devraj Rana | Portfolio preview\n'+url+'\nPress Ctrl+C to stop the local preview.')
    if(process.argv.includes('--open')&&process.platform==='win32')execFile('explorer.exe',[url],{windowsHide:true})
  })
  server.listen(port,'127.0.0.1')
}
