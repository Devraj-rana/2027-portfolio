import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {profile,projects,experiments,forms,shot,art} from '../src/content.ts'
import {getRoute,routes,normalizedPath,notFound} from '../src/routes.ts'
import {searchProjects,findPages,moveItem,resolveSaved} from '../src/collection.ts'
import {makeDraft} from '../src/mail.ts'
import {fracture} from '../src/lab/fracture.ts'
import {LOADING_MS,REVEAL_MS,openingTime,playOpening} from '../src/scene/opening.ts'
import {encoding} from '../scripts/serve.mjs'

test('Portfolio search covers every public page once and handles accented and partial terms',()=>{
  const matches=query=>findPages(query).map(row=>row.path)
  assert.deepEqual(matches('   ').sort(),routes.map(r=>r.path).sort())
  assert.deepEqual(matches('CAFE order'),['/work/chill-yard'])
  assert.deepEqual(matches('Café ORDER'),matches('cafe order'))
  assert.deepEqual(matches(profile.email),['/contact'])
  assert.deepEqual(matches('glass'),['/lab/glass-shatter','/lab/liquid-glass'])
  assert.deepEqual(matches('no-matching-destination'),[])
  assert.equal(matches('')[0],'/')
})

test('All user projects, experiments and distinct pages have working identifiers',()=>{
  assert.equal(projects.length,7)
  assert.equal(experiments.length,10)
  assert.equal(routes.length,22)
  assert.equal(new Set(routes.map(r=>r.path)).size,routes.length)
  assert.equal(new Set(routes.map(r=>r.title)).size,routes.length)
  assert.equal(normalizedPath('/contact/?from=work#top'),'/contact')
  assert.equal(getRoute('/work/unknown'),notFound)
  assert.equal(normalizedPath('/work/hisaab/index.html'),'/work/hisaab')
  assert.equal(profile.name,'Devraj Rana')
  assert.equal(profile.email,'contact@devrajrana.dev')
  assert.deepEqual(profile.socials.map(([label])=>label),['GitHub','LinkedIn','Instagram','X','Telegram'])
  for(const url of [...projects.map(p=>p.url),...profile.socials.map(s=>s[1]),profile.support]){
    assert.equal(new URL(url).protocol,'https:')
    assert.equal((url.match(/:\/\//g)||[]).length,1)
  }
})

test('Every image pair, sculpture and study has a nonempty local WebP fallback',async()=>{
  const images=[
    ...projects.flatMap(p=>[shot(p),shot(p,true)]),
    ...forms.map((_,i)=>'/forms/'+i+'.webp'),
    ...art.flatMap(name=>['/lab/'+name+'.webp','/lab/'+name+'-sm.webp'])
  ]
  for(const src of images){
    const image=await readFile('public'+src)
    assert.ok(image.length>2000)
    assert.equal(image.subarray(8,12).toString(),'WEBP')
  }
  const font=await readFile('src/fonts/rana-display.woff')
  assert.equal(font.subarray(0,4).toString(),'wOFF')
  assert.equal(font.readUInt32BE(8),font.byteLength)
})

test('The 2 s loader transitions to a 1.5 s shatter on the same clock',()=>{
  assert.equal(LOADING_MS,2000)
  assert.equal(REVEAL_MS,1500)
  assert.deepEqual(openingTime(1000),{load:.5,shatter:0,done:false})
  assert.deepEqual(openingTime(2000),{load:1,shatter:0,done:false})
  assert.deepEqual(openingTime(2750),{load:1,shatter:.5,done:false})
  assert.equal(openingTime(3499).done,false)
  assert.deepEqual(openingTime(3500),{load:1,shatter:1,done:true})
  assert.deepEqual(openingTime(4000),openingTime(3500))
})

test('Throttled frames still reveal at 2 s, release the page at 3.5 s and respect Skip',()=>{
  let now=0,id=0
  const timers=new Map(),frames=new Map(),events=[]
  const clock={
    performance:{now:()=>now},
    requestAnimationFrame(cb){frames.set(++id,cb);return id},
    cancelAnimationFrame(key){frames.delete(key)},
    setTimeout(cb,delay){timers.set(++id,{cb,at:now+delay});return id},
    clearTimeout(key){timers.delete(key)},
  }
  const advance=ms=>{
    now+=ms
    for(const [key,{at,cb}] of timers)if(at<=now){timers.delete(key);cb()}
  }
  const play=()=>playOpening(phase=>events.push([now,phase.load,phase.shatter]),()=>events.push('done'),clock)
  play()
  advance(1999)
  assert.deepEqual(events,[[0,0,0]])
  advance(1)
  assert.deepEqual(events.at(-1),[2000,1,0])
  assert.equal(frames.size,1)
  advance(1499)
  assert.equal(events.length,2)
  advance(1)
  assert.equal(events.at(-1),'done')
  assert.equal(frames.size+timers.size,0)
  const cancel=play()
  advance(250)
  cancel()
  advance(5000)
  assert.equal(events.length,4)
  assert.equal(frames.size+timers.size,0)
})

test('Fracture meshes fill the unit square on phone, wide and off-centre hits',()=>{
  for(const [x,y] of [[.5,.5],[.06,.18],[.82,.944],[.24,.77]]){
    for(const aspect of [.42,1,1.76,2.54]){
      const shards=fracture(x,y,aspect)
      let area=0
      for(const {vertices:[a,b,c]} of shards){
        for(const n of [...a,...b,...c])assert.ok(n>=-1e-7&&n<=1.0000001)
        area+=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))*.5
      }
      assert.ok(shards.length>=99)
      assert.ok(Math.abs(area-1)<1e-6,'Fracture area '+area)
    }
  }
})

test('Search matches multiple words, ignores case, accepts café without accents and honours filters',()=>{
  assert.equal(searchProjects(' ').length,7)
  assert.equal(searchProjects('cafe YARD')[0].slug,'chill-yard')
  assert.equal(searchProjects('hisaab','Website').length,0)
  assert.equal(searchProjects('','Web app').length,4)
  assert.equal(searchProjects('no-such-project').length,0)
  assert.equal(searchProjects('socialinsight.tech')[0].slug,'social-insight')
  assert.equal(searchProjects('Instagram analytics')[0].name,'Social Insight')
})

test('Bookmarks survive ordering, duplicates and stale storage',()=>{
  const ids=['hisaab','bad-slug','hisaab','chill-yard',null,'bachat-bites']
  const saved=resolveSaved(ids)
  assert.equal(saved.length,3)
  assert.deepEqual(moveItem(saved,0,2).map(p=>p.slug),['chill-yard','bachat-bites','hisaab'])
  assert.equal(saved[0].slug,'hisaab')
  assert.equal(moveItem(saved,0,-1),saved)
  assert.deepEqual(resolveSaved({}),[])
})

test('Contact preserves punctuation, line breaks and consent for project links',()=>{
  const fields=new FormData()
  fields.set('name',' Test & Company ')
  fields.set('email','visitor+dev@example.com')
  fields.set('message','Can we add a 3D viewer?\nNotes + costs & a #link.')
  const draft=makeDraft('3D & motion',fields,[])
  const link=new URL(draft.url)
  assert.equal(link.protocol,'mailto:')
  assert.equal(link.pathname,profile.email)
  assert.equal(link.searchParams.get('subject'),'3D & motion enquiry from Test & Company')
  assert.equal(link.searchParams.get('body'),draft.message)
  assert.ok(!draft.message.includes(projects[0].url))
  const withWork=makeDraft('Website',fields,[projects[1],projects[0]])
  assert.ok(withWork.message.includes(projects[0].url))
  assert.ok(withWork.message.indexOf(projects[1].url)<withWork.message.indexOf(projects[0].url))
})

test('Preview chooses Brotli or gzip according to browser preferences',()=>{
  assert.equal(encoding('gzip, deflate, br'),'.br')
  assert.equal(encoding('br;q=0, gzip'),'.gz')
  assert.equal(encoding('gzip;q=0, br;q=0'),'')
  assert.equal(encoding(),'')
})
