import {build} from 'vite'
import {readFile,writeFile,mkdir,readdir,copyFile} from 'node:fs/promises'
import path from 'node:path'
import {brotliCompressSync,constants,gzipSync} from 'node:zlib'
import {pathToFileURL} from 'node:url'

const root=process.cwd()
const out=path.join(root,'dist')
const ssr=path.join(root,'.cache','server')
await build({
  logLevel:'warn',
  build:{
    ssr:'src/entry-server.tsx',copyPublicDir:false,
    outDir:ssr,emptyOutDir:true,
    rolldownOptions:{output:{entryFileNames:'render.mjs'}},
  },
})
const {routes,notFound,profile,render}=await import(pathToFileURL(path.join(ssr,'render.mjs')).href)
const shell=await readFile(path.join(out,'index.html'),'utf8')
if(!shell.includes('<!--page-html-->'))throw new Error('Missing root placeholder')

const rawSite=process.env.SITE_URL||process.env.CF_PAGES_URL||process.env.VERCEL_PROJECT_PRODUCTION_URL||process.env.VERCEL_URL
const site=rawSite?new URL(/^https?:/.test(rawSite)?rawSite:'https://'+rawSite).origin:''
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const json=value=>JSON.stringify(value).replaceAll('<','\\u003c')
const person={
  '@context':'https://schema.org','@type':'Person',name:profile.name,
  jobTitle:profile.role,email:'mailto:'+profile.email,
  url:site||undefined,sameAs:profile.socials.map(([_,url])=>url),
}

for(const route of [...routes,notFound]){
  const missing=route===notFound
  const canonical=site+route.path
  const meta=[
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="'+escape(profile.name)+'">',
    '<meta property="og:title" content="'+escape(route.title)+'">',
    '<meta property="og:description" content="'+escape(route.description)+'">',
    '<meta property="og:image" content="'+escape(site)+'/share.jpg">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta property="og:image:alt" content="'+escape(profile.name)+' and a chrome sculpture">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:creator" content="@devrajnara">',
    site&&!missing?'<meta property="og:url" content="'+escape(canonical)+'">':'',
    site&&!missing?'<link rel="canonical" href="'+escape(canonical)+'">':'',
    missing?'<meta name="robots" content="noindex">':'',
    route.path==='/'?'<script type="application/ld+json">'+json(person)+'</script>':'',
  ].filter(Boolean).join('\n    ')
  let html=shell.replace(/<title>[^<]*<\/title>/,()=>'<title>'+escape(route.title)+'</title>')
    .replace(/<meta name="description"[^>]+>/,()=>'<meta name="description" content="'+escape(route.description)+'">')
    .replace('<!--page-meta-->',()=>meta)
    .replace('<!--page-html-->',()=>render(route.path))
  if(route.path!=='/')html=html.replace(/<link rel="preload"[^>]*rana-display[^>]*>/g,'')
  const target=missing?path.join(out,'404.html'):path.join(out,route.path,'index.html')
  await mkdir(path.dirname(target),{recursive:true})
  await writeFile(target,html)
}
const robots=['User-agent: *','Allow: /']
if(site){
  const urls=routes.map(r=>'  <url><loc>'+escape(site+r.path)+'</loc></url>').join('\n')
  await writeFile(path.join(out,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls+'\n</urlset>\n')
  robots.push('Sitemap: '+site+'/sitemap.xml')
}
await writeFile(path.join(out,'robots.txt'),robots.join('\n')+'\n')
await mkdir(path.join(out,'licenses'),{recursive:true})
for(const [from,to] of [
  ['src/fonts/Inter-OFL.txt','Inter.txt'],
  ['node_modules/@fontsource/ibm-plex-mono/LICENSE','IBM-Plex-Mono.txt'],
  ['node_modules/three/LICENSE','three.txt'],
  ['node_modules/lucide-react/LICENSE','lucide.txt'],
  ['node_modules/react/LICENSE','react.txt'],
  ['node_modules/react-dom/LICENSE','react-dom.txt'],
  ['node_modules/lenis/LICENSE','lenis.txt'],
]){
  await copyFile(from,path.join(out,'licenses',to))
}

let compressed=0
for(const name of await readdir(out,{recursive:true})){
  if(!/\.(?:css|js|html|svg|xml|json|txt)$/.test(name))continue
  const target=path.join(out,name)
  const data=await readFile(target)
  if(data.length<450)continue
  const br=brotliCompressSync(data,{params:{[constants.BROTLI_PARAM_QUALITY]:8}})
  await writeFile(target+'.br',br)
  await writeFile(target+'.gz',gzipSync(data,{level:9}))
  compressed++
}
console.log('Rendered '+routes.length+' pages + 404. Brotli and gzip enabled for '+compressed+' files.')
