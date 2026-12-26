import {useEffect, useRef, useState} from 'react'
import {Pause, Play, RotateCcw, X} from 'lucide-react'
import {projects,profile,pad,shot} from './content'
import {Asterisk, Link, varStyle, useApp} from './ui'
import {ProjectMedia} from './Work'
import './styles/reel.css'

const frameSeconds=3
const duration=(projects.length+2)*frameSeconds

export function Reel({close}:{close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null)
  const {reduced}=useApp()
  const [playing,play]=useState(true)
  const [t,setTime]=useState(0)
  const index=Math.min(projects.length+1,Math.floor(t/frameSeconds))
  const progress=t/frameSeconds-index
  const project=projects[index-1]
  const end=t>=duration
  function toggle(){
    if(end){setTime(0);play(true)}
    else play(!playing)
  }
  useEffect(()=>{
    const d=dialog.current!
    d.showModal()
    for(const p of projects){
      for(const phone of [true,false]){
        const image=new Image()
        image.src=shot(p,phone)
      }
    }
    return ()=>d.close()
  },[])
  useEffect(()=>{
    if(!playing||end)return
    let id=0,previous=0
    const animate=(now:number)=>{
      const dt=previous?Math.min(.12,(now-previous)/1000):0
      previous=now
      if(!document.hidden)setTime(v=>Math.min(duration,v+dt))
      id=requestAnimationFrame(animate)
    }
    id=requestAnimationFrame(animate)
    return ()=>cancelAnimationFrame(id)
  },[playing,end])
  return <dialog ref={dialog} className="reel" aria-label="Project reel" onCancel={close} data-lenis-prevent=""
    onKeyDown={e=>{
      if(e.target instanceof HTMLInputElement)return
      if(e.key===' '&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();toggle()}
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault()
        setTime(v=>Math.max(0,Math.min(duration,v+(e.key==='ArrowLeft'?-1:1))))
      }
    }}>
    <div className="reel-top">
      <span className="mono"><span className="status-dot"/>{profile.name} &nbsp; / &nbsp; Project reel</span>
      <button aria-label="Close reel" className="round" onClick={close}><X size={21}/></button>
    </div>
    <div className={'reel-frame'+(!project?' reel-end':'')} key={index} style={varStyle({'--p':reduced?.5:progress})}
      onClick={e=>{if(!(e.target instanceof Element && e.target.closest('a')))toggle()}}>
      {project?<><ProjectMedia project={project} eager/>
        <div className="reel-watermark" aria-hidden="true">{project.name}</div>
        <div className="reel-card-title"><span className="mono">{pad(index)} / {pad(projects.length)} &nbsp; {project.domain}</span><h2>{project.name}</h2></div>
      </>:<div className="reel-caption"><Asterisk/>
          <h2>{index===0?profile.name:'Let’s talk'}<span className="accent">.</span></h2>
          {index===0?<div className="mono">{profile.role} &nbsp; / &nbsp; Selected work</div>:
            <Link href="/contact" className="btn fill" onClick={close}>Get in touch</Link>}
        </div>}
      {index>0&&!reduced&&<div className="reel-cut"/>}
    </div>
    <div className="reel-controls">
      <button className="round" aria-label={end?'Replay reel':playing?'Pause reel':'Play reel'} onClick={toggle}>{end?<RotateCcw size={19}/>:playing?<Pause fill="currentColor" size={16}/>:<Play fill="currentColor" size={16}/>}</button>
      <span className="reel-time">00:{pad(Math.floor(t))}</span>
      <div className="reel-progress" style={varStyle({'--played':(t/duration*100)+'%'})}>
        <span/>
        <input type="range" min={0} step={.05} max={duration} value={t} aria-label="Reel position in seconds"
          onChange={e=>setTime(Number(e.currentTarget.value))}/>
      </div>
      <span className="reel-time">00:{pad(duration)}</span>
    </div>
  </dialog>
}
