import {useEffect, useRef, useState} from 'react'
import {ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, GalleryHorizontal, ChevronRight, Columns2, LayoutGrid, List, ScanEye, Maximize2, Monitor, Smartphone, Search, SearchX, X} from 'lucide-react'
import {profile, projects, pad, shot, type Project} from './content'
import {ActionLink, Footer, Link, Magnetic, useApp, varStyle} from './ui'
import {Surface} from './lab/Surface'
import {OpenSaved,Pin} from './References'
import {searchProjects} from './collection'
import {Counter,Decode} from './Kinetics'
import './styles/work.css'

function ShotImage({project,eager,phone=false,describe=false}:{project:Project;eager:boolean;phone?:boolean;describe?:boolean}){
  const src=shot(project,phone)
  const device=phone?'phone':'desktop'
  const [width,height]=project.sizes?.[device]??(phone?[384,863]:[1503,680])
  const alt=describe?project.name+' '+device+' interface for '+project.domain.toLowerCase():''
  const img=useRef<HTMLImageElement>(null)
  useEffect(()=>{
    const element=img.current!
    if(!element.complete)element.setAttribute('data-pending','')
    else element.removeAttribute('data-pending')
  },[src])
  return <img ref={img} src={src} width={width} height={height} loading={eager?'eager':'lazy'} decoding="async" alt={alt} draggable={false}
    onLoad={e=>e.currentTarget.removeAttribute('data-pending')} onError={e=>e.currentTarget.removeAttribute('data-pending')}/>
}

export function ProjectMedia({project:p, format=p.format, eager=false,scene=false}:{
  project:Project; format?:Project['format']; eager?:boolean;scene?:boolean
}) {
  return <div data-scene={scene?'case':undefined} className={'project-media media-'+format+' media-'+p.slug} style={varStyle({'--tone':p.tone,'--inktone':p.ink})} aria-hidden={scene?undefined:true}>
    <div className="media-set"/>
    <div className="devices">
      {format!=='phone'&&<div className="desktop-frame">
        <div className="desktop-bar"><i/><i/><i/><span>{new URL(p.url).hostname}</span></div>
        <ShotImage project={p} eager={eager} describe={scene}/>
      </div>}
      {format!=='desktop'&&<div className="phone-frame">
        <div className="phone-notch"/>
        <ShotImage project={p} eager={eager} phone describe={scene}/>
        <div className="phone-home"/>
      </div>}
    </div>
    <span className="media-sheen"/>
  </div>
}

export function ProjectCard({project:p,index,eager=false}:{project:Project;index:number;eager?:boolean}){
  const {reduced}=useApp()
  return <article className="project-card" data-scene="project">
    <div className="project-art">
    <Link className="project-visual" href={'/work/'+p.slug} aria-label={'View '+p.name+' case study'}
      onPointerMove={e=>{
        if(e.pointerType!=='mouse'||reduced)return
        const r=e.currentTarget.getBoundingClientRect()
        e.currentTarget.style.setProperty('--px',String((e.clientX-r.x)/r.width-.5))
        e.currentTarget.style.setProperty('--py',String((e.clientY-r.y)/r.height-.5))
      }}
      onPointerLeave={e=>{
        e.currentTarget.style.setProperty('--px','0')
        e.currentTarget.style.setProperty('--py','0')
      }}>
      <ProjectMedia project={p} eager={eager}/>
      <div className="card-pointer" aria-hidden="true">View <ArrowUpRight size={15}/></div>
    </Link>
    <Pin project={p}/>
    </div>
    <div className="project-caption">
      <div>
        <h3><Link href={'/work/'+p.slug}>{p.name}</Link> <sup className="mono">{pad(index+1)}</sup></h3>
        <p>{p.domain}<span> / </span>{p.type}</p>
      </div>
      <Magnetic><a className="round live-project" href={p.url} target="_blank" rel="noopener noreferrer" aria-label={'Open '+p.name+' live site in a new tab'} title="Visit live site"><ArrowUpRight size={19}/></a></Magnetic>
    </div>
  </article>
}

export function Selections(){
  return <section id="selected" data-scene="work" className="selected-work wrap" aria-label="Selected work">
    <div className="section-head">
      <h2 aria-label="Selected work.">{Array.from('Selected work.').map((c,i)=>
        <span className={c==='.'?'accent':''} aria-hidden="true" style={varStyle({'--order':i/13})} key={i}>{c===' '?'\u00a0':c}</span>)}</h2>
      <ActionLink href="/work" style="outline">All work ({pad(projects.length)})</ActionLink>
    </div>
    <div className="project-grid">{projects.slice(0,4).map((p,i)=>
      <ProjectCard project={p} key={p.slug} index={i}/>)}</div>
    <Link className="all-work" href="/work">See all {projects.length} projects <ArrowUpRight size={20}/></Link>
  </section>
}
const filters=['All',...new Set(projects.map(p=>p.type))]

function ListItem({p}:{p:Project}){
  return <div className="index-item">
    <Link href={'/work/'+p.slug}>
      <span className="mono">{pad(projects.indexOf(p)+1)}</span>
      <div className="list-thumb"><ProjectMedia project={p}/></div>
      <h2>{p.name}</h2>
      <span>{p.domain}</span>
      <span>{p.type}</span>
      <ArrowUpRight size={26} strokeWidth={1.4}/>
    </Link>
    <Pin project={p}/>
  </div>
}
type View='grid'|'list'|'carousel'

function Carousel({items}:{items:Project[]}){
  const [index,setIndex]=useState(0)
  const p=items[index]
  const origin=useRef<number|null>(null)
  const swiped=useRef(false)
  const offset=(dir:number)=>setIndex(i=>(i+dir+items.length)%items.length)
  return <section className="depth" aria-label="Project carousel" aria-roledescription="carousel"
    onKeyDown={e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault()
        offset(e.key==='ArrowLeft'?-1:1)
      }
    }}>
    <div className="depth-stage" onPointerDown={e=>{
      if(e.button!==0)return
      origin.current=e.clientX;swiped.current=false
    }} onPointerMove={e=>{
      if(origin.current!==null&&Math.abs(e.clientX-origin.current)>12){
        swiped.current=true
        if(!e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.setPointerCapture(e.pointerId)
      }
    }} onPointerUp={e=>{
      if(origin.current!==null&&Math.abs(e.clientX-origin.current)>43)offset(e.clientX>origin.current?-1:1)
      origin.current=null
    }} onPointerCancel={()=>{origin.current=null}} onDragStart={e=>e.preventDefault()}>
      {items.map((item,i)=>{
        let distance=i-index
        if(distance>items.length/2)distance-=items.length
        if(distance<-items.length/2)distance+=items.length
        const center=i===index
        return <div className={'depth-card'+(center?' focused':'')} key={item.slug}
          style={varStyle({'--distance':distance,'--depth':Math.abs(distance)})} inert={Math.abs(distance)>1}>
          <ProjectMedia project={item} eager={center}/>
          {center?<Link href={'/work/'+item.slug} draggable={false} aria-label={'View '+item.name+' case study'}
            onClick={e=>{if(swiped.current&&e.detail)e.preventDefault()}}/>:
            <button aria-label={'Focus '+item.name} tabIndex={-1} onClick={e=>{if(!swiped.current||!e.detail)setIndex(i)}}/>}
        </div>
      })}
    </div>
    <div className="depth-caption">
      <div aria-live="polite" key={p.slug}>
        <h2><Link href={'/work/'+p.slug}>{p.name} <ArrowUpRight size={20}/></Link></h2>
        <p>{p.domain} &nbsp; / &nbsp; {p.type}</p>
      </div>
      <Pin project={p}/>
      {items.length>1&&<div className="depth-step">
        <button className="round" aria-label="Previous project" onClick={()=>offset(-1)}><ArrowLeft size={17}/></button>
        <span className="mono"><Counter value={index+1}/> / {pad(items.length)}</span>
        <button className="round" aria-label="Next project" onClick={()=>offset(1)}><ArrowRight size={17}/></button>
      </div>}
    </div>
  </section>
}

export function Work(){
  const [view,setView]=useState<View>('grid')
  const [input,setInput]=useState('')
  const [query,setQuery]=useState('')
  const search=useRef<HTMLInputElement>(null)
  useEffect(()=>{
    const id=window.setTimeout(()=>setQuery(input),input?180:0)
    return ()=>window.clearTimeout(id)
  },[input])
  const [filter,setFilter]=useState(filters[0])
  useEffect(()=>{
    try{
      const storedView=sessionStorage.getItem('dr-view')
      if(storedView==='list'||storedView==='carousel')setView(storedView)
      const stored=sessionStorage.getItem('dr-filter')
      if(stored && filters.includes(stored))setFilter(stored)
    }catch{/* storage is optional */}
  },[])
  function filterBy(f:string){
    setFilter(f)
    try{sessionStorage.setItem('dr-filter',f)}catch{/* storage is optional */}
  }
  function change(v:View){
    setView(v)
    try{sessionStorage.setItem('dr-view',v)}catch{/* storage is optional */}
  }
  const items=searchProjects(query,filter)
  return <>
    <section className="inner-page wrap work-page">
      <div className="work-heading">
        <h1 className="page-title"><Decode text="Work"/><span className="accent">.</span><sup className="mono">(<Counter value={items.length}/>)</sup></h1>
      </div>
      <div className="work-tools">
        <div className="filters" role="group" aria-label="Filter work">
          {filters.map(f=><button key={f} onClick={()=>filterBy(f)} aria-pressed={filter===f}>{f==='All'?f:f+'s'}</button>)}
        </div>
        <div className="work-options">
        <div className="work-search" role="search">
          <Search size={16}/><input ref={search} type="search" aria-label="Search projects" autoComplete="off" placeholder="Search projects" maxLength={100} value={input}
            onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==='Escape')setInput('')}}/>
          <button aria-label="Clear search" onClick={()=>{setInput('');search.current?.focus()}}><X size={16}/></button>
        </div>
        <OpenSaved/>
        <div className="switcher" role="group" aria-label="Display">
          <button onClick={()=>change('grid')} aria-label="Grid view" title="Grid" aria-pressed={view==='grid'}><LayoutGrid size={16}/></button>
          <button onClick={()=>change('carousel')} aria-label="Carousel view" title="Carousel" aria-pressed={view==='carousel'}><GalleryHorizontal size={17}/></button>
          <button onClick={()=>change('list')} aria-label="List view" title="List" aria-pressed={view==='list'}><List size={19}/></button>
        </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{items.length} projects shown</p>
      {!items.length&&<div className="empty-search">
        <SearchX size={34}/><h2>No matching projects</h2>
        <p>Try a project name, a category, or a word like “food”.</p>
        <button className="btn" onClick={()=>{setInput('');setQuery('');filterBy('All');search.current?.focus()}}>Show all projects</button>
      </div>}
      {items.length>0&&(view==='carousel'?<Carousel key={query+filter} items={items}/>:<div key={view+filter+query} className={view==='list'?'work-list':'project-grid'}>
        {items.map((p,i)=>view==='list'?<ListItem p={p} key={p.slug}/>:<ProjectCard project={p} key={p.slug} eager={i<2} index={projects.indexOf(p)}/>)}
      </div>)}
    </section>
    <Footer/>
  </>
}

function ScreenView({project:p}:{project:Project}){
  const [device,setDevice]=useState<Project['format']>(p.format==='phone'?'phone':'desktop')
  const modal=useRef<HTMLDialogElement>(null)
  const [inspect,setInspect]=useState(false)
  return <section className="screen-section" data-reveal="">
    <div className="screen-tabs">
      <h2>Interface</h2>
      <div className="switcher" role="group" aria-label="Choose preview">
        <button aria-label="Liquid glass magnifier" title="Liquid glass magnifier" onClick={()=>{
          if(device==='pair')setDevice('desktop')
          setInspect(!inspect)
        }} aria-pressed={inspect}><ScanEye size={18}/></button>
        <button aria-label="Desktop" title="Desktop" aria-pressed={device==='desktop'} onClick={()=>setDevice('desktop')}><Monitor size={17}/></button>
        <button aria-label="Phone" title="Phone" aria-pressed={device==='phone'} onClick={()=>setDevice('phone')}><Smartphone size={17}/></button>
        <button aria-label="Both screens" title="Both screens" aria-pressed={device==='pair'} onClick={()=>{setInspect(false);setDevice('pair')}}><Columns2 size={17}/></button>
      </div>
    </div>
    {inspect?<div className={'screen-lens inspect-'+device}>
      <Surface key={device} kind="lens" source={shot(p,device==='phone')}/>
    </div>:<button className="open-screen" onClick={()=>modal.current?.showModal()} aria-label={'Expand '+p.name+' '+device+' preview'}>
      <ProjectMedia key={device} project={p} format={device} eager/>
      <span className="expand-screen round"><Maximize2 size={18}/></span>
    </button>}
    {inspect&&<div className="lens-info"><span>Move over the screen to inspect. Hold to zoom in.</span>
      <button onClick={()=>setInspect(false)}>Exit magnifier <X size={15}/></button></div>}
    <dialog className="screen-modal" ref={modal} data-lenis-prevent="" aria-label={'Preview of '+p.name} onClick={e=>{if(e.target===modal.current)modal.current.close()}}>
      <button className="round" aria-label="Close preview" onClick={()=>modal.current?.close()}><X size={21}/></button>
      {device!=='phone'&&<img className="full-desktop" src={shot(p)} alt={p.name+' desktop homepage'} loading="lazy"/>}
      {device!=='desktop'&&<img className="full-phone" src={shot(p,true)} alt={p.name+' mobile homepage'} loading="lazy"/>}
    </dialog>
  </section>
}

export function CaseStudy({project:p}:{project:Project}){
  const index=projects.indexOf(p)
  const next=projects[(index+1)%projects.length]
  return <>
    <article className="case inner-page wrap" style={varStyle({'--tone':p.tone})}>
      <div className="case-top">
        <Link href="/work" className="back"><ArrowLeft size={16}/> All work</Link>
        <span className="mono">Project {pad(index+1)} / {pad(projects.length)}</span>
      </div>
      <div className="case-intro">
        <div>
          <div className="eyebrow"><span className="status-dot"/>{p.type} &nbsp; / &nbsp; {p.domain}</div>
          <h1>{p.name}<span className="accent">.</span></h1>
        </div>
        <div className="case-description">
          <p>{p.description}</p>
          <div className="case-credit">Built by <Link href="/about" rel="author">{profile.name} <ArrowUpRight size={14}/></Link></div>
          <div className="case-actions">
            <a href={p.url} target="_blank" rel="noopener noreferrer" className="btn fill">Visit live site <ArrowUpRight size={18}/></a>
            <Pin project={p} caption/>
          </div>
        </div>
      </div>
      <ProjectMedia project={p} eager scene/>
      <div className="case-problem" data-reveal="">
        <div className="eyebrow">The brief <ArrowDownRight size={16}/></div>
        <div><h2>{p.problem}</h2><p>{p.approach}</p></div>
      </div>
      <ScreenView project={p}/>
      <section className="decisions" aria-label="Key features">
        {p.details.map(([title,description],i)=><div className="decision" key={title} data-reveal="">
          <p className="mono">{pad(i+1)}</p>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>)}
      </section>
      <Link href={'/work/'+next.slug} className="next-case" data-reveal="">
        <div className="next-preview"><ProjectMedia project={next}/></div>
        <div><span className="eyebrow">Next project</span><h2>{next.name}</h2></div><ChevronRight size={40}/>
      </Link>
    </article>
    <Footer compact/>
  </>
}
