import {useRef, useState} from 'react'
import {ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown, Maximize2, Minimize2, RotateCcw} from 'lucide-react'
import {experiments, pad} from '../content'
import {Link, useApp, Footer} from '../ui'
import {Surface} from './Surface'
import {Decode} from '../Kinetics'
import {Book} from './Book'
import {PhotoTrail, Flashlight, FollowText} from './PointerStudies'
import {ScrollStudy} from './ScrollStudy'
import '../styles/lab.css'

type Slug = typeof experiments[number]['slug']
function Study({name}:{name:Slug}){
  switch(name){
    case 'glass-shatter':return <Surface kind="glass"/>
    case 'silk-page':return <Surface kind="silk"/>
    case 'flashlight-mode':return <Flashlight/>
    case 'pour-scroll':return <ScrollStudy sunset={false}/>
    case 'pond-ripple':return <Surface kind="water"/>
    case 'photo-trail':return <PhotoTrail/>
    case 'sunset-scroll':return <ScrollStudy sunset/>
    case 'follow-text':return <FollowText/>
    case 'book-flip':return <Book/>
    case 'liquid-glass':return <Surface kind="lens"/>
  }
}

export function Lab({selected}:{selected:number}){
  const {navigate,path}=useApp()
  const [reset,setReset]=useState(0)
  const [zoom,setZoom]=useState(false)
  const viewer=useRef<HTMLDialogElement>(null)
  const exp=experiments[selected]
  const to=(n:number)=>'/lab/'+experiments[(n+experiments.length)%experiments.length].slug
  function toggle(){
    const d=viewer.current!
    d.close()
    if(zoom)d.show()
    else d.showModal()
    setZoom(!zoom)
  }
  return <>
    <section className="inner-page lab wrap">
      <div className="lab-heading">
        <h1><Decode text="Motion lab"/><span className="accent">.</span></h1>
        <span className="mono">{pad(experiments.length)} experiments</span>
      </div>
      <div className="lab-layout">
        <nav className="experiments" aria-label="All experiments">
          {experiments.map(({slug,name},i)=>
            <Link href={'/lab/'+slug} aria-current={selected===i?'page':undefined} key={slug}>
              <span className="mono">{pad(i+1)}</span>{name}<ArrowUpRight size={17}/></Link>)}
        </nav>
        <label className="mobile-picker">
          <select value={exp.slug} aria-label="Choose an experiment" onChange={e=>navigate('/lab/'+e.currentTarget.value)}>
            {experiments.map(({slug,name},i)=><option key={slug} value={slug}>{pad(i+1)} / {name}</option>)}
          </select>
          <ChevronDown size={18}/>
        </label>
        <dialog open ref={viewer} className="viewer" aria-label={exp.name+' experiment'} data-lenis-prevent={zoom?'':undefined}
          onCancel={e=>{e.preventDefault();if(zoom)toggle()}}>
          <div className="lab-stage">
            <div className="lab-art" key={path+'-'+reset}><Study name={exp.slug}/></div>
            <div className="lab-buttons">
              <button className="round" title="Restart" aria-label="Restart experiment" onClick={()=>setReset(n=>n+1)}><RotateCcw size={16}/></button>
              <button className="round" title={zoom?'Exit expanded view':'Expand'} aria-label={zoom?'Exit expanded view':'Expand experiment'} onClick={toggle}>
                {zoom?<Minimize2 size={16}/>:<Maximize2 size={16}/>}
              </button>
            </div>
          </div>
          <div className="lab-caption">
            <div aria-live="polite" key={path}>
              <h2>{exp.name}</h2>
              <p>{exp.hint}</p>
            </div>
            <div className="lab-step">
              <Link className="round" href={to(selected-1)} aria-label="Previous experiment"><ArrowLeft size={18}/></Link>
              <Link className="round" href={to(selected+1)} aria-label="Next experiment"><ArrowRight size={18}/></Link>
            </div>
          </div>
        </dialog>
      </div>
    </section>
    <Footer compact/>
  </>
}
