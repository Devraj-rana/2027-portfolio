import {audioRange} from './audio-range.mjs'

// Cloudflare's static asset service returns whole MP3s even for Range requests.
// Keep regular pages on the static route. Only the small reel score needs slices.
export default {
  async fetch(request,env){
    if(new URL(request.url).pathname!=='/audio/dr-reel.mp3'||!['GET','HEAD'].includes(request.method)){
      return env.ASSETS.fetch(request)
    }
    const fileRequest=new Request(request)
    fileRequest.headers.delete('Range')
    fileRequest.headers.delete('If-Range')
    const file=await env.ASSETS.fetch(fileRequest)
    if(file.status!==200)return file
    const headers=new Headers(file.headers)
    headers.set('Accept-Ranges','bytes')
    headers.set('Content-Type','audio/mpeg')
    headers.set('Cache-Control','public, max-age=86400, stale-while-revalidate=604800')
    const value=request.headers.get('Range')
    const validator=request.headers.get('If-Range')
    if(request.method==='HEAD'||!value||(validator&&validator!==headers.get('ETag'))){
      return new Response(file.body,{headers})
    }

    const data=await file.arrayBuffer()
    const range=audioRange(value,data.byteLength)
    headers.delete('Content-Encoding')
    headers.delete('Content-Length')
    if(!range)return new Response(data,{headers})
    headers.set('Content-Range',range.contentRange)
    if(range.status===416)return new Response(null,{status:416,headers})
    const part=data.slice(range.start,range.end+1)
    return new Response(part,{status:206,headers})
  }
}
