// Bundle an offline copy without changing the regular lazy-loaded website.
import {build} from 'vite'
import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises'
import {resolve,dirname} from 'node:path'

const output=resolve(process.argv[2]||'./preview/Devraj-Rana.html')
const result=await build({
  logLevel:'warn',
  build:{
    write:false,copyPublicDir:false,cssCodeSplit:false,modulePreload:false,
    assetsInlineLimit:()=>true,chunkSizeWarningLimit:1800,
    rolldownOptions:{input:'src/main.tsx',output:{codeSplitting:false}},
  },
})
const assets=(Array.isArray(result)?result[0]:result).output
const chunks=assets.filter(a=>a.type==='chunk')
if(chunks.length!==1)throw Error('Standalone export requires one script.')
const js=chunks[0].code.replace(/<\/script/gi,'<\\/script')
let css=assets.filter(a=>a.fileName.endsWith('.css')).map(a=>a.source).join('\n')
const data=async(name,mime)=>'data:'+mime+';base64,'+(await readFile('public/'+name)).toString('base64')
const images={'/audio/dr-reel.mp3':await data('audio/dr-reel.mp3','audio/mpeg')}
for(const folder of ['work','forms','lab']){
  for(const file of await readdir('public/'+folder)){
    if(!file.endsWith('.webp'))continue
    const key=folder+'/'+file
    images['/'+key]=await data(key,'image/webp')
  }
}
css=css.replace(/url\(["']?(\/(?:lab|forms)\/[-a-z0-9]+\.webp)["']?\)/g,(_,key)=>'var(--art-'+key.split('/').pop().split('.')[0]+')')
if(/url\(["']?\//.test(css))throw Error('Unbundled static asset in standalone styles.')
const seed='window.portfolioImages='+JSON.stringify(images)+';for(const [key,url] of Object.entries(window.portfolioImages)){if(!key.startsWith("/work/")&&key.endsWith(".webp"))document.documentElement.style.setProperty("--art-"+key.split("/").pop().slice(0,-5),"url("+url+")")}'
const icon=await data('mark.svg','image/svg+xml')
const html=(await readFile('index.html','utf8'))
  .replace(/<link rel="preload"[^>]*>/g,'')
  .replace('href="/mark.svg"',()=> 'href="'+icon+'"')
  .replace('<!--page-meta-->',()=>'<style>'+css+'</style>')
  .replace('(location.pathname===', '(true || location.pathname===')
  .replace('<script type="module" src="/src/main.tsx"></script>',()=>'<script>'+seed+'</script>\n<script type="module">'+js+'</script>')
await mkdir(dirname(output),{recursive:true})
await writeFile(output,html)
console.log('Standalone preview saved to '+output+' ('+Math.round(Buffer.byteLength(html)/1024)+' KB)')
