import {useEffect,useRef,useState} from 'react'
import {ArrowDown,ArrowLeft,ArrowRight,ArrowUp,ArrowUpRight,AudioLines,LayoutList,Play,VolumeX} from 'lucide-react'
import {Email,Link,Mark,MotionButton,Socials,Theme,useApp,useMountLayout,varStyle} from './ui'
import {projects,profile,pad,shot,type Project} from './content'
import {asset} from './runtime'
import {Reel} from './Reel'
import {reelScore} from './reelTimeline'
import {chapter,compactQuery,itinerary,sample,startFlight,stops,workStart} from './scene/flight'
import type {Camera,universe} from './scene/universe'
import './styles/spatial.css'

type Go=(index:number)=>void
const story=[
  {label:'About me',title:'Hi, I’m Devraj.',text:'I’m a full-stack developer from Roorkee, now based in Greater Noida. I build websites and web apps people use in everyday life.'},
  {label:'Full-stack development',title:'From tap to table.',text:'A customer taps a dish at Chill Yard. Behind that tap, the menu, table number and order have to reach the right people together.'},
  {label:'Creative development',title:'Code in motion.',text:'I use Three.js, shaders and the browser’s own drawing tools to turn a mouse movement, swipe or scroll into something you can feel.'},
]
const captions=['Scroll or drag to explore','Scroll through my story','Scroll through projects','Back to the beginning']

function AboutChapter({index,go}:{index:number;go:Go}){
  const i=Math.max(0,Math.min(index-1,story.length-1)),s=story[i]
  return <section className="space-story" aria-label="About Devraj">
    <div className="beat-tabs" aria-label="About chapters">
      {story.map(({label},n)=><button key={label} className="astro-label" aria-label={label}
        aria-current={i===n?'step':undefined} onClick={()=>go(n+1)}>{pad(n+1)}</button>)}
    </div>
    <div className="space-prose" key={s.label}>
      <div className="astro-label"><b/>{s.label}</div>
      <h2>{s.title}</h2>
      <p>{s.text}</p>
      <Link className="star-link" href={i===2?'/lab':'/about'}>{i===2?'Explore motion lab':'More about me'} <ArrowUpRight size={17}/></Link>
    </div>
  </section>
}

function Exhibit({project:p,index,visible}:{project:Project;index:number;visible:boolean}){
  const [hot,setHot]=useState(false)
  return <article className="exhibit" style={varStyle({'--project':p.tone})}
    onPointerMove={e=>{
      if(e.pointerType!=='mouse')return
      const rect=e.currentTarget.getBoundingClientRect()
      e.currentTarget.style.setProperty('--tx',String((e.clientX-rect.left)/rect.width-.5))
      e.currentTarget.style.setProperty('--ty',String((e.clientY-rect.top)/rect.height-.5))
    }} onPointerEnter={()=>setHot(true)} onPointerLeave={()=>setHot(false)}>
    <Link href={'/work/'+p.slug} aria-label={'View '+p.name+' case study'}>
      <div className="exhibit-id astro-label"><span>{pad(index+1)}</span><i/>{p.type}</div>
      <div className="exhibit-shot">
        <img src={shot(p)} width="1503" height="680" alt={p.name+' website'} loading={visible?'eager':'lazy'} draggable={false}/>
        {(visible||hot)&&<img className="exhibit-phone" src={shot(p,true)} width="384" height="863" alt="" draggable={false}/>}
      </div>
      <div className="exhibit-title"><div><h3>{p.name}</h3><p>{p.domain}</p></div><ArrowUpRight size={22}/></div>
    </Link>
  </article>
}

function Gallery({index,perPage,pages,go}:{index:number;perPage:number;pages:number;go:Go}){
  const at=Math.max(0,Math.min(index-workStart,pages-1))
  return <section className="space-gallery" aria-label="Selected work">
    <div className="gallery-head">
      <h2 className="astro-label">Selected work <span>/ {pad(projects.length)}</span></h2>
      <Link className="star-link" href="/work">All work <ArrowUpRight size={15}/></Link>
    </div>
    {Array.from({length:pages},(_,page)=><div key={page} className="project-pair" inert={page!==at}
      aria-hidden={page!==at} data-offset={Math.sign(page-at)}>
      {projects.slice(page*perPage,(page+1)*perPage).map((p,n)=>
        <Exhibit key={p.slug} index={page*perPage+n} project={p} visible={Math.abs(index-workStart-page)<2}/>)}
      {perPage===2&&page===pages-1&&projects.length%2===1&&
        <Link className="archive-gate" href="/work"><LayoutList/><span>Project index</span><ArrowUpRight/></Link>}
    </div>)}
    <div className="gallery-switch">
      <button className="space-round" aria-label="Previous projects" disabled={!at} onClick={()=>go(index-1)}><ArrowLeft size={17}/></button>
      <div className="gallery-dots">{Array.from({length:pages},(_,page)=><button key={page}
        aria-current={page===at?'step':undefined} onClick={()=>go(workStart+page)}
        aria-label={'Show '+projects.slice(page*perPage,(page+1)*perPage).map(p=>p.name).join(' and ')}><i/></button>)}</div>
      <button className="space-round" aria-label={at===pages-1?'Go to contact':'Next projects'} onClick={()=>go(index+1)}><ArrowRight size={17}/></button>
    </div>
  </section>
}

function Closing(){
  return <section className="space-contact" aria-label="Contact Devraj">
    <div className="astro-label"><b/>Available for work</div>
    <h2>Let’s talk.</h2>
    <Email/>
    <Link className="star-link" href="/contact">Start a project <ArrowUpRight size={17}/></Link>
    <Socials/>
    <div className="space-copy astro-label">© 2027 Devraj Rana</div>
  </section>
}

function Sound({paused}:{paused:boolean}){
  const audio=useRef<HTMLAudioElement>(null)
  const [enabled,enable]=useState(false)
  useEffect(()=>{
    const el=audio.current!
    const sync=()=>{
      if(paused||!enabled||document.hidden){el.pause();return}
      el.volume=.32
      el.play().catch(err=>{if(err.name!=='AbortError')enable(false)})
    }
    sync()
    document.addEventListener('visibilitychange',sync)
    return ()=>{el.pause();document.removeEventListener('visibilitychange',sync)}
  },[enabled,paused])
  return <>
    <audio loop preload="none" ref={audio} src={asset(reelScore)}/>
    <button className="space-audio astro-label" aria-label={enabled?'Mute background music':'Play background music'}
      aria-pressed={enabled} onClick={()=>enable(!enabled)}>
      <span className="space-round">{enabled?<AudioLines size={19}/>:<VolumeX size={18}/>}</span>
      <span>Sound {enabled?'on':'off'}</span>
    </button>
  </>
}

export function SpatialHome({pageView}:{pageView:()=>void}){
  const {reduced}=useApp()
  const [compact,compactMode]=useState(false)
  const [beat,setBeat]=useState(0)
  const [reel,showReel]=useState(false)
  const track=useRef<HTMLDivElement>(null),stage=useRef<HTMLDivElement>(null)
  const driver=useRef<ReturnType<typeof startFlight>|null>(null)
  const field=useRef<ReturnType<typeof universe>|null>(null)
  const current=useRef(0)
  const camera=useRef<Camera>({frame:sample(0,0,0,1),reduced,paused:false,compact:false})
  const progress=useRef<HTMLInputElement>(null)
  const plan=itinerary(projects.length,compact)
  const {last}=plan,active=chapter(beat,last)
  const go:Go=value=>driver.current?.go(value)
  useMountLayout(()=>{
    const mq=matchMedia(compactQuery)
    const resize=()=>{
      const isSmall=mq.matches
      const small=camera.current.compact
      if(small===isSmall)return
      const oldPlan=itinerary(projects.length,small),next=itinerary(projects.length,isSmall)
      const i=current.current
      const mapped=i===oldPlan.last?next.last:i<workStart?i:workStart+Math.floor((i-workStart)*oldPlan.perPage/next.perPage)
      current.current=mapped
      camera.current.compact=isSmall
      setBeat(mapped)
      compactMode(isSmall)
    }
    resize()
    mq.addEventListener('change',resize)
    return ()=>mq.removeEventListener('change',resize)
  },[])
  useMountLayout(()=>{
    const el=stage.current!
    const cam=camera.current
    cam.reduced=reduced
    if(compact!==cam.compact)return
    const travel=startFlight(track.current!,plan,current.current,reduced,f=>{
      cam.frame=f
      if(f.index!==current.current){current.current=f.index;setBeat(f.index)}
      el.style.setProperty('--warp',reduced?'0':f.speed.toFixed(4))
      el.style.setProperty('--route',(100*f.place/last).toFixed(3)+'%')
      if(progress.current)progress.current.value=String(f.place)
      field.current?.invalidate()
    })
    driver.current=travel
    return ()=>{travel.dispose();driver.current=null}
  },[compact,reduced,last])
  useEffect(()=>{
    let active=true
    const el=stage.current!
    import('./scene/universe').then(({universe})=>{
      if(active)field.current=universe(el,camera.current)
    }).catch(()=>{el.dataset.field='simple'})
    return ()=>{active=false;field.current?.dispose();field.current=null}
  },[])
  useEffect(()=>{
    camera.current.paused=reel
    field.current?.invalidate()
  },[reel])

  const next=active===3?0:beat+1
  const skipLabel=active===3?'Return to intro':active===0?'Explore About':beat===last-1?'Explore Contact':'Continue to next scene'
  return <>
    <div className="journey" style={varStyle({'--stops':last})} ref={track}>
    <div className="space" ref={stage} data-lenis-prevent="" data-chapter={active} data-field="simple">
      <div className="space-sky" aria-hidden="true">
        <canvas className="stardust"/>
        <div className="horizon-light"/>
        <canvas className="cosmos"/>
        <div className="sky-fallback"><canvas/><Mark/></div>
        <div className="space-shade"/>
      </div>
      <header className="space-top">
        <button className="space-brand" aria-label="Devraj Rana home" onClick={()=>go(0)}><Mark/></button>
        <nav className="space-nav" aria-label="Main">
          {stops.map((label,i)=><button className="astro-label" key={label}
            aria-current={active===i?'step':undefined} onClick={()=>go(plan.anchors[i])}>
            <span>{label}</span>
          </button>)}
        </nav>
        <div className="space-options">
          <Link href="/lab" className="astro-label">Lab <ArrowUpRight size={14}/></Link>
          <Theme/>
          <button className="page-view" title="Switch to page view" aria-label="Switch to page view" onClick={pageView}><LayoutList size={19}/></button>
        </div>
      </header>

      <div className="space-content">
        <div className="space-pane space-intro" inert={active!==0} aria-hidden={active!==0}>
          <h1>Devraj Rana.</h1>
          <div className="orbital-role">
            <p>{profile.role}</p>
            <button className="space-watch astro-label" onClick={()=>showReel(true)}>
              <span><Play size={11} fill="currentColor"/></span>Play reel <i/> 00:36
            </button>
          </div>
        </div>
        <div className="space-pane" inert={active!==1} aria-hidden={active!==1}>
          <AboutChapter index={beat} go={go}/>
        </div>
        <div className="space-pane" inert={active!==2} aria-hidden={active!==2}>
          <Gallery index={beat} perPage={plan.perPage} pages={plan.pages} go={go}/>
        </div>
        <div className="space-pane" inert={active!==3} aria-hidden={active!==3}><Closing/></div>
      </div>

      <footer className="flight-controls">
        <Sound paused={reel}/>
        <div className="space-position">
          <button className="astro-label" onClick={()=>go(next)}>{captions[active]}</button>
          <div className="timeline">
            <span>{pad(active+1)}</span>
            <div className="flight-line">
              <div className="flight-points">{plan.anchors.map(v=><i key={v} style={{left:(100*v/last)+'%'}}/>)}</div>
              <span/>
              <input ref={progress} aria-label="Explore scenes" type="range" min="0" max={last} defaultValue={0} step={1}
                aria-valuetext={stops[active]+' · '+(beat+1)+' of '+(last+1)} onChange={e=>go(Number(e.currentTarget.value))}/>
            </div>
            <span>{pad(stops.length)}</span>
          </div>
        </div>
        <div className="flight-actions">
          <MotionButton/>
          <button className="space-round next-scene" title={skipLabel} aria-label={skipLabel} onClick={()=>go(next)}>
            {active===3?<ArrowUp size={20}/>:<ArrowDown size={20}/>}
          </button>
        </div>
      </footer>
      <div className="sr-only" role="status">{stops[active]} {active===1?story[beat-1]?.label:active===2?projects.slice((beat-workStart)*plan.perPage,(beat-workStart+1)*plan.perPage).map(p=>p.name).join(', '):''}</div>
    </div>
    </div>
    {reel&&<Reel close={()=>showReel(false)}/>}
  </>
}
