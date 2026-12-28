import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {profile,projects} from '../src/content.ts'
import {routes} from '../src/routes.ts'
import {pageTags} from '../src/metadata.ts'

const publicURL=process.env.SITE_URL||profile.site
const site=new URL(/^https?:/.test(publicURL)?publicURL:'https://'+publicURL).origin
const read=path=>readFile('dist/'+path,'utf8')
const html=path=>read((path==='/'?'':path.slice(1)+'/')+'index.html')
const graphOf=raw=>JSON.parse(raw.match(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/s)[1])['@graph']
const text=s=>s.replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim()

test('Every public page has one canonical URL, an indexable server-rendered heading and a matching identity',async()=>{
  const descriptions=new Set()
  for(const route of routes){
    const body=await html(route.path)
    const url=site+route.path
    assert.equal((body.match(/rel="canonical"/g)||[]).length,1)
    assert.ok(body.includes('rel="canonical" href="'+url+'"'))
    assert.ok(body.includes('property="og:url" content="'+url+'"'))
    assert.ok(body.includes('name="robots" content="index, follow, max-image-preview:large"'))
    assert.ok(body.includes('name="twitter:card" content="summary_large_image"'))
    assert.ok(body.includes('<title>'+route.title+'</title>'))
    assert.ok(route.title.includes(profile.name))
    assert.ok(route.description.includes(profile.name))
    descriptions.add(route.description)
    const graph=graphOf(body)
    const person=graph.find(node=>node['@type']==='Person')
    const page=graph.find(node=>node['@id']===url+'#page')
    assert.equal(person.name,profile.name)
    assert.equal(person.email,profile.email)
    assert.equal(page.author['@id'],person['@id'])
    assert.equal(page.url,url)
    assert.equal(page.description,route.description)
    assert.deepEqual(person.sameAs,profile.socials.map(([,url])=>url))
    assert.ok(pageTags(route,site).some(tag=>tag.text===JSON.stringify({'@context':'https://schema.org','@graph':graph})))
    if(route.path!=='/'){
      const crumbs=graph.find(node=>node['@type']==='BreadcrumbList').itemListElement
      assert.equal(crumbs.at(-1).item,url)
      assert.equal(crumbs[0].item,site+'/')
      assert.deepEqual(crumbs.map(item=>item.position),crumbs.map((_,i)=>i+1))
    }
    const title=text(body.match(/<h1\b.*?<\/h1>/s)[0])
    assert.ok(title.length>1)
    assert.doesNotMatch(title,/0123456789|WorkWork|About meAbout me/)
    if(route.path==='/')assert.equal(title,profile.name)
  }
  assert.equal(descriptions.size,routes.length)
})

test('About, project and Lab markup identifies actual people, collections and case studies',async()=>{
  const about=graphOf(await html('/about'))
  const profilePage=about.find(n=>n['@type']==='ProfilePage')
  assert.equal(profilePage.mainEntity['@id'],about.find(n=>n['@type']==='Person')['@id'])
  for(const path of ['/work','/lab']){
    const body=await html(path)
    const list=graphOf(body).find(n=>n['@type']==='CollectionPage').mainEntity
    const entries=routes.filter(r=>r.path.startsWith(path+'/'))
    assert.equal(list.numberOfItems,entries.length)
    assert.deepEqual(list.itemListElement.map(i=>i.url),entries.map(r=>site+r.path))
    for(const entry of entries)assert.ok(body.includes('href="'+entry.path+'"'))
  }
  for(const p of projects){
    const body=await html('/work/'+p.slug)
    const item=graphOf(body).find(n=>n['@type']==='CreativeWork')
    assert.equal(item.url,p.url)
    assert.ok(body.includes('href="'+p.url+'"'))
    assert.equal(item.description,p.description)
    for(const image of item.image)assert.ok((await readFile('dist/'+new URL(image).pathname.slice(1))).length>1024)
  }
  const work=await html('/work')
  assert.doesNotMatch(work,/class="work-heading"[^]*?<svg[^>]*class="asterisk/)
  const home=await html('/')
  const links=body=>Array.from(body.matchAll(/href="\/work\/([a-z-]+)"/g),m=>m[1])
  const order=['bhookha','pakhi-nest','vinay-vishal','chill-yard','hisaab','bachat-bites','social-insight']
  assert.deepEqual([...new Set(links(work))].slice(0,order.length),order)
  assert.deepEqual([...new Set(links(home))],order)
  assert.ok((await html('/contact')).includes('mailto:'+profile.email))
})

test('The crawler files cover the full site and exclude the error page',async()=>{
  const sitemap=await read('sitemap.xml')
  const urls=Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g),m=>m[1])
  assert.deepEqual(urls,routes.map(r=>site+r.path))
  const guide=await read('llms.txt')
  for(const url of urls)assert.ok(guide.includes('('+url+')'),url)
  assert.ok(guide.includes(profile.email))
  const robots=await read('robots.txt')
  assert.ok(robots.includes('Sitemap: '+site+'/sitemap.xml'))
  assert.ok(robots.includes('User-agent: *\nAllow: /'))
  const missing=await read('404.html')
  assert.match(missing,/name="robots" content="noindex"/)
  assert.doesNotMatch(missing,/rel="canonical"|application\/ld\+json/)
})

test('Initial HTML explains Devraj’s work and offers real links without running the animation',async()=>{
  const home=await html('/')
  const nav=home.match(/<nav class="space-nav"[^>]*>(.*?)<\/nav>/s)[1]
  assert.deepEqual([...nav.matchAll(/href="([^"]+)"/g)].map(m=>m[1]),['/','/about','/work','/contact'])
  assert.ok(text(home).includes(profile.location))
  assert.ok(text(home).includes(profile.role))
  assert.ok(text(home).includes(profile.intro))
  assert.ok(home.includes('role="group" aria-label="About chapters"'))
  assert.ok(home.includes('aria-label="01–02 Bhookha and Pakhi Nest Lunch"'))
  assert.match(home,/<button\b(?=[^>]*aria-pressed="true")(?=[^>]*aria-label="3D portfolio")[^>]*>/)
  assert.ok(home.includes('aria-label="Classic portfolio"'))
  const about=await html('/about')
  assert.ok(text(about).includes('How does the 3D portfolio work?'))
  assert.ok(text(about).includes(profile.education.bachelors))
  assert.ok(text(about).includes('What apps have you built?'))
  for(const slug of ['chill-yard','social-insight'])assert.ok(about.includes('href="/work/'+slug+'"'))
  const graph=graphOf(home)
  const person=graph.find(n=>n['@type']==='Person')
  const page=graph.find(n=>n['@id']===site+'/#page')
  assert.equal(page.mainEntity['@id'],person['@id'])
  assert.equal(person.mainEntityOfPage['@id'],site+'/about#page')
  assert.equal(person.alumniOf.name,profile.education.bachelors)
  assert.equal(page.mentions.length,projects.length)
  for(const p of projects){
    const study=await html('/work/'+p.slug)
    const work=graphOf(study).find(n=>n['@type']==='CreativeWork')
    assert.equal(work.creator['@id'],person['@id'])
    assert.equal(work.abstract,p.approach)
    assert.ok(text(study).includes('Built by '+profile.name))
    assert.ok(page.mentions.some(item=>item['@id']===work['@id']&&item.url===p.url))
  }
})

test('Sharing previews match their files and both screen sizes appear in the image sitemap',async()=>{
  const sitemap=await read('sitemap.xml')
  const urls=Array.from(sitemap.matchAll(/<image:loc>(.*?)<\/image:loc>/g),m=>m[1])
  assert.equal(new Set(urls).size,projects.length*2)
  for(const p of projects){
    for(const suffix of ['.webp','-phone.webp'])assert.ok(urls.includes(site+'/work/'+p.slug+suffix))
  }
  for(const route of routes){
    const tags=pageTags(route,site)
    const meta=name=>tags.find(t=>t.attrs.property===name||t.attrs.name===name)?.attrs.content
    const url=meta('og:image')
    assert.equal(url,meta('twitter:image'))
    const data=await readFile('dist'+new URL(url).pathname)
    const image=graphOf(await html(route.path)).find(n=>n['@type']==='ImageObject')
    assert.equal(image.url,url)
    assert.equal(image.caption,meta('og:image:alt'))
    assert.ok(data.length>1024)
    let width,height
    if(meta('og:image:type')==='image/webp'){
      assert.equal(data.toString('ascii',12,16),'VP8 ')
      width=data.readUInt16LE(26)&0x3fff
      height=data.readUInt16LE(28)&0x3fff
    }else{
      assert.equal(data.readUInt16BE(),0xffd8)
      for(let i=2;i<data.length-10&&data[i]===255;i+=2+data.readUInt16BE(i+2)){
        if([192,193,194].includes(data[i+1])){
          height=data.readUInt16BE(i+5)
          width=data.readUInt16BE(i+7)
          break
        }
      }
    }
    assert.deepEqual([image.width,image.height],[width,height])
    assert.deepEqual([Number(meta('og:image:width')),Number(meta('og:image:height'))],[width,height])
  }
})
