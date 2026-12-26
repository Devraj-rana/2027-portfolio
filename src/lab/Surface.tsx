import {useEffect, useRef, useState, type PointerEvent} from 'react'
import {useApp} from '../ui'
import type {MaterialKind} from './materials'
import '../styles/materials.css'

type Runtime=ReturnType<typeof import('./materials').runMaterial>
const labels={glass:'Glass. Tap or press Enter to shatter and restore.',silk:'Silk. Move or press the arrows to stretch.',water:'Water. Tap or press Enter to make a ripple.',lens:'Glass lens. Move with arrows. Enter changes the image.'}

export function Surface({kind,ambient=false,source}:{kind:MaterialKind;ambient?:boolean;source?:string}){
  const [near,setNear]=useState(!ambient)
  const holder=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(near)return
    const observer=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting){setNear(true);observer.disconnect()}
    },{rootMargin:'340px'})
    observer.observe(holder.current!)
    return ()=>observer.disconnect()
  },[near])
  const {reduced}=useApp()
  const canvas=useRef<HTMLCanvasElement>(null)
  const material=useRef<Runtime|null>(null)
  const input=useRef({x:.5,y:.48,down:false})
  const down=useRef([0,0])
  const [ready,setReady]=useState(false)
  const [unavailable,setUnavailable]=useState(false)
  const [alternate,setAlternate]=useState(false)
  useEffect(()=>{
    if(!near)return
    setReady(false)
    const c=canvas.current!
    let alive=true
    const success=()=>{if(alive){setReady(true);setUnavailable(false)}}
    const fallback=()=>{if(alive)setUnavailable(true)}
    import('./materials').then(({runMaterial})=>{
      if(alive)material.current=runMaterial(c,kind,input.current,reduced,success,fallback,ambient,source)
    }).catch(fallback)
    return ()=>{alive=false;material.current?.dispose();material.current=null}
  },[kind,reduced,near,ambient,source])
  function move(e:PointerEvent<HTMLCanvasElement>){
    const r=e.currentTarget.getBoundingClientRect()
    input.current.x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))
    input.current.y=Math.max(0,Math.min(1,(r.bottom-e.clientY)/r.height))
    material.current?.move()
    if(unavailable){
      e.currentTarget.parentElement?.style.setProperty('--x',input.current.x*100+'%')
      e.currentTarget.parentElement?.style.setProperty('--y',(1-input.current.y)*100+'%')
    }
  }
  function activate(){
    if(unavailable)setAlternate(prev=>!prev)
    else material.current?.activate()
  }
  return <div ref={holder} className={'material kind-'+kind+(near?'':' far')+(source?' custom-texture':'')+(ready&&!unavailable?' material-ready':'')+(unavailable?' fallback':'')+(alternate?' alt':'')}>
    <div className="material-back" style={source?{backgroundImage:'url("'+source+'")'}:undefined} aria-hidden="true"/>
    <div className="material-front" aria-hidden="true"/>
    <canvas ref={canvas} tabIndex={ambient?-1:0} aria-hidden={ambient||undefined} aria-label={source?'Magnifying glass. Move with arrows or hold to zoom.':labels[kind]} role={ambient?undefined:'button'}
      onPointerMove={move}
      onPointerDown={e=>{
        input.current.down=true
        down.current=[e.clientX,e.clientY]
        if(!ambient)e.currentTarget.setPointerCapture(e.pointerId)
        move(e)
      }}
      onPointerCancel={()=>{input.current.down=false;material.current?.move()}}
      onPointerUp={e=>{
        input.current.down=false
        if(Math.hypot(e.clientX-down.current[0],e.clientY-down.current[1])<8)activate()
        material.current?.move()
      }}
      onPointerLeave={()=>{input.current.down=false;material.current?.move()}}
      onKeyDown={e=>{
        const inp=input.current
        if(e.key==='Enter'||e.key===' ')activate()
        else if(e.key==='ArrowRight')inp.x=Math.min(1,inp.x+.07)
        else if(e.key==='ArrowLeft')inp.x=Math.max(0,inp.x-.07)
        else if(e.key==='ArrowDown')inp.y=Math.max(0,inp.y-.07)
        else if(e.key==='ArrowUp')inp.y=Math.min(1,inp.y+.07)
        else return
        e.preventDefault();material.current?.move()
      }}/>
  </div>
}
