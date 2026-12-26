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
