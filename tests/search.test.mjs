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
    if(route.path==='/')assert.equal(title,'Devraj Rana.')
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
  assert.deepEqual([...new Set(links(home))],order.slice(0,4))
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
