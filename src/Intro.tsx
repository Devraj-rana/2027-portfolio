import {useRef} from 'react'
import {MoveRight} from 'lucide-react'
import {useMountLayout} from './ui'
import {profile} from './content'
import {opening} from './scene/opening'
import './styles/intro.css'

export function Intro(){
  const box=useRef<HTMLDialogElement>(null)
  const canvas=useRef<HTMLCanvasElement>(null)
  const counter=useRef<HTMLDivElement>(null)
  const bar=useRef<HTMLSpanElement>(null)
  const end=useRef(()=>{})
  useMountLayout(()=>{
    const root=document.documentElement
    const dialog=box.current!
    if(root.dataset.intro!=='load')return
    let stop=()=>{}
    const close=()=>{
      stop()
      stop=()=>{}
      delete root.dataset.intro
      dialog.close()
      canvas.current?.removeAttribute('width')
      canvas.current?.removeAttribute('height')
    }
    end.current=close
    try{
      dialog.showModal()
      stop=opening(canvas.current!,counter.current!,bar.current!,()=>{root.dataset.intro='open'},close)
    }catch{close()} // The site stays usable if the browser cannot draw the intro.
    return close
  },[])
  return <dialog className="intro-screen" aria-label="Opening animation" ref={box}
    data-lenis-prevent="" onCancel={()=>end.current()}>
    <canvas ref={canvas} aria-hidden="true"/>
    <div className="boot-row boot-top">
      <span className="mono boot-title">
        <span>{profile.name}</span>
        <i aria-hidden="true">/</i>
        <span>Portfolio 2027</span>
      </span>
      <button className="mono" onClick={()=>end.current()} aria-label="Skip intro">Skip <MoveRight size={16}/></button>
    </div>
    <div className="boot-row boot-bottom" data-nosnippet="" aria-hidden="true">
      <div className="mono boot-label"><span className="status-dot"/>Loading</div>
      <div className="boot-track"><span ref={bar}/></div>
      <div className="boot-number" ref={counter}>
        {[0,1,2].map(n=><span key={n}>0<br/>1<br/>2<br/>3<br/>4<br/>5<br/>6<br/>7<br/>8<br/>9<br/>0</span>)}
      </div>
      <sup>%</sup>
    </div>
  </dialog>
}
