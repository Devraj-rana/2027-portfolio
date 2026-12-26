import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import worker from '../scripts/reel-worker.mjs'

const name='/audio/dr-reel.mp3'
const track=await readFile('public'+name)
const env={ASSETS:{async fetch(request){
  if(new URL(request.url).pathname!==name)return new Response('Not found',{status:404})
  assert.equal(request.headers.has('Range'),false)
  if(request.headers.get('If-None-Match')==='"test"')return new Response(null,{status:304})
  return new Response(request.method==='HEAD'?null:track,{
    headers:{ETag:'"test"','Content-Type':'audio/mpeg','Content-Length':String(track.length)}
  })
}}}
const get=(headers={},method='GET',path=name)=>worker.fetch(new Request('https://devrajrana.dev'+path,{headers,method}),env)

test('Only the reel MP3 opts into Cloudflare Worker delivery and supports complete downloads',async()=>{
  const config=JSON.parse(await readFile('wrangler.jsonc','utf8'))
  assert.deepEqual(config.assets.run_worker_first,[name])
  assert.equal(config.assets.binding,'ASSETS')
  const head=await get({},'HEAD')
  assert.equal(head.headers.get('accept-ranges'),'bytes')
  assert.equal(Number(head.headers.get('content-length')),track.length)
  assert.equal(head.body,null)
  for(const headers of [{},{Range:'bytes=-'},{Range:'bytes=0-1,9-10'},{Range:'bytes=0-1','If-Range':'"old"'}]){
    const response=await get(headers)
    assert.equal(response.status,200)
    assert.deepEqual(Buffer.from(await response.arrayBuffer()),track)
  }
  assert.equal((await get({'If-None-Match':'"test"'})).status,304)
  assert.equal((await get({},'GET','/unknown')).status,404)
})

test('The edge returns exact first, middle, open-ended and suffix MP3 ranges',async()=>{
  const n=track.length
  for(const [value,start,end] of [['0-1',0,1],['62000-66095',62000,66095],['100000-',100000,n-1],['-300',n-300,n-1],['0-'+n,0,n-1]]){
    const part=await get({Range:'bytes='+value,'If-Range':'"test"'})
    assert.equal(part.status,206)
    assert.equal(part.headers.get('accept-ranges'),'bytes')
    assert.equal(part.headers.get('content-type'),'audio/mpeg')
    assert.equal(part.headers.get('content-range'),'bytes '+start+'-'+end+'/'+n)
    assert.deepEqual(Buffer.from(await part.arrayBuffer()),track.subarray(start,end+1))
  }
  for(const value of [n+'-','-0','100-54']){
    const invalid=await get({Range:'bytes='+value})
    assert.equal(invalid.status,416)
    assert.equal(invalid.headers.get('content-range'),'bytes */'+n)
    assert.equal(invalid.body,null)
  }
})
