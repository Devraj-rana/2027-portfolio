import {experiments,profile,projects} from './content.ts'
import {getRoute,notFound,type Route} from './routes.ts'

type HeadTag={tag:'meta'|'link'|'script',attrs:Record<string,string>,text?:string}
type Entity=Record<string,unknown>
const id=(value:string)=>({'@id':value})
const profileURL='/about'
function previewFor(route:Route,origin:string){
  const project=projects.find(p=>route.path==='/work/'+p.slug)
  const [width,height]=project?(project.sizes?.desktop??[1503,680]):[1200,630]
  const url=origin+(project?'/work/'+project.slug+'.webp':'/devraj-rana.jpg')
  const alt=project?project.name+' desktop interface for '+project.domain.toLowerCase():profile.name+' in particles above a blue wave on his interactive developer portfolio'
  return {url,width,height,alt,type:project?'image/webp':'image/jpeg'}
}

function collection(url:string,items:readonly {slug:string,name:string}[]){
  return {
    '@type':'ItemList','@id':url+'#list',numberOfItems:items.length,
    itemListElement:items.map(({slug,name},index)=>({
      '@type':'ListItem',position:index+1,name,url:url+'/'+slug,
    })),
  }
}

// Share one person and one site identity across all of the public documents.
// A case study and the product it describes have separate URLs.
function schema(route:Route,origin:string){
  const {path,title,description}=route
  const url=origin+path
  const home=origin+'/'
  const personId=home+'#devraj-rana'
  const siteId=home+'#website'
  const person={
    '@type':'Person','@id':personId,name:profile.name,url:home,
    jobTitle:profile.role,email:profile.email,
    description:profile.headline,
    mainEntityOfPage:id(origin+profileURL+'#page'),
    homeLocation:{'@type':'City',name:'Greater Noida',containedInPlace:{'@type':'Country',name:'India'}},
    alumniOf:{'@type':'CollegeOrUniversity',name:profile.education.bachelors},
    knowsAbout:['Full-stack web development',...profile.skills],
    sameAs:profile.socials.map(([,href])=>href),
  }
  const site={
    '@type':'WebSite','@id':siteId,url:home,name:profile.name,
    alternateName:'devrajrana.dev',inLanguage:'en',publisher:id(personId),about:id(personId),
  }
  const page:Entity={
    '@type':'WebPage','@id':url+'#page',url,name:title,description,inLanguage:'en',
    isPartOf:id(siteId),author:id(personId),
  }
  const preview=previewFor(route,origin)
  const image={
    '@type':'ImageObject','@id':url+'#preview',url:preview.url,contentUrl:preview.url,
    caption:preview.alt,width:preview.width,height:preview.height,
  }
  page.image=id(url+'#preview')
  if(path==='/'||path.startsWith('/work/'))page.primaryImageOfPage=id(url+'#preview')
  const graph:Entity[]=[person,site,page,image]
  if(path==='/'){
    page.about=id(personId)
    page.hasPart=['/about','/work','/lab','/contact'].map(p=>id(origin+p+'#page'))
    page.mentions=projects.map(p=>({'@type':'CreativeWork','@id':origin+'/work/'+p.slug+'#work',
      name:p.name,url:p.url,creator:id(personId),mainEntityOfPage:id(origin+'/work/'+p.slug+'#page')}))
  }
  if(path!=='/'){
    const crumbs=[getRoute('/')]
    if(path.split('/').length===3)crumbs.push(getRoute('/'+path.split('/')[1]))
    crumbs.push(route)
    const list={
      '@type':'BreadcrumbList','@id':url+'#breadcrumbs',
      itemListElement:crumbs.map((r,index)=>({
        '@type':'ListItem',position:index+1,name:r.label,item:origin+r.path,
      })),
    }
    page.breadcrumb=id(list['@id'])
    graph.push(list)
  }
  if(path==='/'||path==='/about'||path==='/contact'){
    if(path===profileURL){
      page['@type']='ProfilePage'
      page.about=id(personId)
      page.relatedLink=projects.map(p=>origin+'/work/'+p.slug)
    }
    if(path==='/contact')page['@type']='ContactPage'
    page.mainEntity=id(personId)
  }else if(path==='/work'||path==='/lab'){
    page['@type']='CollectionPage'
    page.mainEntity=collection(url,path==='/work'?projects:experiments)
  }else{
    const project=projects.find(p=>path==='/work/'+p.slug)
    const work:Entity={
      '@type':'CreativeWork','@id':url+'#work',name:route.label,
      url:project?.url??url,creator:id(personId),mainEntityOfPage:id(url+'#page'),
      description:project?.description??description,
    }
    if(project){
      work.genre=project.domain
      work.abstract=project.approach
      work.author=id(personId)
      work.publisher=id(personId)
      work.image=[origin+'/work/'+project.slug+'.webp',origin+'/work/'+project.slug+'-phone.webp']
    }
    page.mainEntity=id(url+'#work')
    graph.push(work)
  }
  return {'@context':'https://schema.org','@graph':graph}
}

export function pageTags(route:Route,origin:string):HeadTag[]{
  const missing=route.path===notFound.path
  const tags:HeadTag[]=[]
  const named=(name:string,content:string)=>tags.push({tag:'meta',attrs:{name,content}})
  const og=(key:string,content:string)=>tags.push({tag:'meta',attrs:{property:'og:'+key,content}})
  named('author',profile.name)
  named('robots',missing?'noindex':'index, follow, max-image-preview:large')
  if(missing)return tags

  const url=origin+route.path
  const {url:preview,width,height,alt,type}=previewFor(route,origin)
  tags.push({tag:'link',attrs:{rel:'author',href:origin+profileURL}})
  tags.push({tag:'link',attrs:{rel:'canonical',href:url}})
  og('type',route.path==='/about'?'profile':'website')
  og('site_name',profile.name)
  og('locale','en_IN')
  if(route.path===profileURL){
    tags.push({tag:'meta',attrs:{property:'profile:first_name',content:'Devraj'}})
    tags.push({tag:'meta',attrs:{property:'profile:last_name',content:'Rana'}})
  }
  og('url',url)
  og('title',route.title)
  og('description',route.description)
  og('image',preview)
  og('image:type',type)
  og('image:width',String(width))
  og('image:height',String(height))
  og('image:alt',alt)
  named('twitter:card','summary_large_image')
  named('twitter:creator','@devrajnara')
  named('twitter:title',route.title)
  named('twitter:description',route.description)
  named('twitter:image',preview)
  named('twitter:image:alt',alt)
  tags.push({tag:'script',attrs:{type:'application/ld+json'},
    text:JSON.stringify(schema(route,origin)).replaceAll('<','\\u003c')})
  return tags
}

// Only update nodes owned by this site. A soft navigation must not keep
// the previous page's canonical URL, structured data or 404 directive.
export function syncPageHead(route:Route){
  document.title=route.title
  document.querySelector('meta[name="description"]')?.setAttribute('content',route.description)
  if(location.protocol==='file:')return
  const head=document.head
  if(head.dataset.route===route.path)return
  const fragment=document.createDocumentFragment()
  for(const {tag,attrs,text} of pageTags(route,head.dataset.origin||profile.site)){
    const node=document.createElement(tag)
    node.setAttribute('data-portfolio','')
    for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value)
    if(text)node.textContent=text
    fragment.append(node)
  }
  head.querySelectorAll('[data-portfolio]').forEach(el=>el.remove())
  head.append(fragment)
  head.dataset.route=route.path
}
