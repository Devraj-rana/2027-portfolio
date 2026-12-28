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
const {routes,notFound,profile,projects,experiments,render,pageTags}=await import(pathToFileURL(path.join(ssr,'render.mjs')).href)
const shell=await readFile(path.join(out,'index.html'),'utf8')
if(!shell.includes('<!--page-html-->'))throw new Error('Missing root placeholder')

// Keep the public origin stable on local builds and alternative hostnames.
const rawSite=process.env.SITE_URL||profile.site
const site=new URL(/^https?:/.test(rawSite)?rawSite:'https://'+rawSite).origin
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function renderTag({tag,attrs,text}){
  const attributes=Object.entries(attrs).map(([key,value])=>key+'="'+escape(value)+'"').join(' ')
  const start='<'+tag+' '+attributes+' data-portfolio>'
  return tag==='script'?start+text+'</script>':start
}

for(const route of [...routes,notFound]){
  const missing=route===notFound
  const meta=pageTags(route,site).map(renderTag).join('\n    ')
  let html=shell.replace(/<title>[^<]*<\/title>/,()=>'<title>'+escape(route.title)+'</title>')
    .replace(/<meta name="description"[^>]+>/,()=>'<meta name="description" content="'+escape(route.description)+'">')
    .replace('<head>',()=>'<head data-origin="'+escape(site)+'" data-route="'+escape(route.path)+'">')
    .replace('<!--page-meta-->',()=>meta)
    .replace('<!--page-html-->',()=>render(route.path))
  if(route.path!=='/')html=html.replace(/<link rel="preload"[^>]*rana-display[^>]*>/g,'')
  const target=missing?path.join(out,'404.html'):path.join(out,route.path,'index.html')
  await mkdir(path.dirname(target),{recursive:true})
  await writeFile(target,html)
}
const urls=routes.map(r=>{
  const project=projects.find(p=>r.path==='/work/'+p.slug)
  const images=project?['/work/'+project.slug+'.webp','/work/'+project.slug+'-phone.webp']:[]
  const media=images.map(src=>'<image:image><image:loc>'+escape(site+src)+'</image:loc></image:image>').join('')
  return '  <url><loc>'+escape(site+r.path)+'</loc>'+media+'</url>'
}).join('\n')
await writeFile(path.join(out,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'+urls+'\n</urlset>\n')
await writeFile(path.join(out,'robots.txt'),'User-agent: *\nAllow: /\nSitemap: '+site+'/sitemap.xml\n')

// A plain-text directory for readers and tools that prefer Markdown.
const links=items=>items.map(([title,path,detail])=>'- ['+title+']('+site+path+')'+(detail?' — '+detail:'')).join('\n')
const guide=[
  '# '+profile.name,'> '+profile.headline,
  '## About '+profile.name,
  profile.name+' is from Roorkee and works in '+profile.location+'. His tools include '+profile.skills.join(', ')+'.',
  'For website, web app and interactive 3D enquiries, email ['+profile.email+'](mailto:'+profile.email+').',
  '## Portfolio',
  links([['Home','/'],['About '+profile.name,'/about'],['All projects','/work'],['Motion Lab','/lab'],['Contact','/contact',profile.email]]),
  '## Projects',
  links(projects.map(p=>[p.name,'/work/'+p.slug,p.description+' '+p.approach+' [Live project]('+p.url+')'])),
  '## Motion Lab',
  links(experiments.map(e=>[e.name,'/lab/'+e.slug,e.hint])),
  '## Profiles',profile.socials.map(([name,url])=>'- ['+name+']('+url+')').join('\n'),
]
await writeFile(path.join(out,'llms.txt'),guide.join('\n\n')+'\n')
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
