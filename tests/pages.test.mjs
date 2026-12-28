import {test,before,after} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {readFile,stat} from 'node:fs/promises'
import {routes} from '../src/routes.ts'
import {preview} from '../scripts/serve.mjs'

let server,origin
const get=(path,options={})=>fetch(origin+path,{signal:AbortSignal.timeout(5000),...options})

before(async()=>{
  server=await preview()
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  origin='http://127.0.0.1:'+server.address().port
})
after(async()=>{
  if(server?.listening){
    server.closeAllConnections()
    await new Promise(ok=>server.close(ok))
  }
})

test('Every deep link returns its own complete HTML document',async()=>{
  const internal=new Set(routes.map(r=>r.path))
  const assets=new Set()
  for(const route of routes){
    const response=await get(route.path)
    assert.equal(response.status,200,route.path)
    const html=await response.text()
    assert.ok(html.includes('<title>'+route.title+'</title>'),route.path)
    assert.equal((html.match(/<h1\b/g)||[]).length,1)
    assert.ok(html.includes('2027'))
    assert.ok(html.includes('aria-label="Search portfolio"'),route.path)
    assert.ok(html.includes(route.path==='/'?'aria-label="Contact Devraj"':'aria-label="Footer"'),route.path)
    assert.ok(html.includes('aria-label="Social links"'),route.path)
    if(['/','/about','/work'].includes(route.path)){
      assert.match(html,/<a[^>]+href="\/contact"[^>]*><span>Start a project<\/span>/)
      assert.ok(html.includes('mailto:contact@devrajrana.dev'))
    }
    assert.ok(html.includes('<meta property="og:image"'))
    assert.ok(!html.includes('<!--page-'))
    assert.ok(!html.includes('2026 Devraj'))
    for(const [,url] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)){
      if(url.includes('.'))assets.add(url)
      else assert.ok(internal.has(url),'Missing internal link '+url)
    }
  }
  for(const src of assets)assert.equal((await get(src,{method:'HEAD'})).status,200,src)
  assert.ok((await stat('dist/share.jpg')).size>1024)
})

test('Both compiled reel layouts keep paired phones to the right of desktop content',async()=>{
  const html=await readFile('dist/index.html','utf8')
  const stylesheet=html.match(/href="(\/assets\/[^"]+\.css)"/)[1]
  const css=await readFile('dist'+stylesheet,'utf8')
  const frames=Array.from(css.matchAll(/\.reel-studio \.media-pair \.phone-frame\s*\{([^}]+)\}/g),m=>m[1])
  assert.equal(frames.length,2)
  for(const rule of frames){
    const width=Number(rule.match(/\bwidth:\s*([\d.]+)%/)?.[1])
    const right=Number(rule.match(/\bright:\s*([\d.]+)%/)?.[1])
    assert.ok(right>=3&&right+width<=35,'The phone should stay in the right third')
  }
})

test('The reel soundtrack is served as seekable audio, including byte ranges',async()=>{
  const path='/audio/dr-reel.mp3'
  const track=await readFile('public'+path)
  const head=await get(path,{method:'HEAD'})
  assert.equal(head.headers.get('content-type'),'audio/mpeg')
  assert.equal(Number(head.headers.get('content-length')),track.length)
  assert.equal(head.headers.get('accept-ranges'),'bytes')
  for(const [range,from,to] of [['0-1',0,2],['128-255',128,256],['-96',track.length-96,track.length]]){
    const part=await get(path,{headers:{Range:'bytes='+range}})
    assert.equal(part.status,206)
    assert.deepEqual(Buffer.from(await part.arrayBuffer()),track.subarray(from,to))
  }
  assert.equal((await get(path,{headers:{Range:'bytes='+track.length+'-'}})).status,416)
})

test('Unknown URLs get the branded 404 with no indexing',async()=>{
  const response=await get('/unknown/page')
  assert.equal(response.status,404)
  const body=await response.text()
  assert.ok(body.includes('Page not found'))
  assert.ok(body.includes('noindex'))
  assert.equal((await get('/src/content.ts')).status,404)
  assert.equal((await get('/contact/')).status,200)
})

test('Brotli and gzip both round trip, immutable assets and cache validation work',async()=>{
  const raw=await readFile('dist/index.html','utf8')
  for(const enc of ['br','gzip','identity']){
    const res=await get('/',{headers:{'Accept-Encoding':enc}})
    assert.equal(res.headers.get('content-encoding'),enc==='identity'?null:enc)
    assert.equal(await res.text(),raw)
    const tag=res.headers.get('etag')
    const cached=await get('/',{headers:{'Accept-Encoding':enc,'If-None-Match':tag}})
    assert.equal(cached.status,304)
  }
  const asset=raw.match(/src="(\/assets\/[^"]+\.js)"/)[1]
  const script=await get(asset,{method:'HEAD'})
  assert.match(script.headers.get('cache-control'),/immutable/)
  assert.match(script.headers.get('content-type'),/javascript/)
  assert.equal((await get('/contact',{method:'POST'})).status,405)
})
