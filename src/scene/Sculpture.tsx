import {useEffect, useRef, useState} from 'react'
import {ArrowLeft, ArrowRight, MoveHorizontal} from 'lucide-react'
import {forms,pad} from '../content'
import {asset} from '../runtime'
import {Counter} from '../Kinetics'
import {useApp,Magnetic} from '../ui'

type Engine = ReturnType<typeof import('./renderer').createSculpture>
export function Sculpture({initial=0,simple=false,onChange,pulse=0,paused=false}:{
  initial?:number;simple?:boolean;onChange?:(shape:number)=>void;pulse?:number;paused?:boolean
}){
  const {reduced}=useApp()
  const [index,setIndex]=useState(initial)
  const [loaded,setLoaded]=useState(false)
  const [lost,setLost]=useState(false)
  const [grab,setGrab]=useState(false)
  const [hint,setHint]=useState(false)
  const canvas=useRef<HTMLCanvasElement>(null)
  const host=useRef<HTMLDivElement>(null)
  const engine=useRef<Engine | null>(null)
  const input=useRef({form:initial,x:0,y:0,scroll:0,dragX:0,dragY:0,pulse:0,reduced,paused,dragging:false})
  const start=useRef([0,0,0,0])
  useEffect(()=>{input.current.paused=paused;if(!paused)engine.current?.invalidate()},[paused])
  useEffect(()=>{input.current.reduced=reduced;engine.current?.invalidate()},[reduced])
  useEffect(()=>{
    if(!pulse||input.current.reduced)return
    input.current.pulse=1
    engine.current?.invalidate()
  },[pulse])
  function switchTo(increment:number){
    const next=(index+increment+forms.length)%forms.length
    setIndex(next)
    onChange?.(next)
    input.current.form=next
    input.current.dragX=0
    input.current.dragY=0
    engine.current?.invalidate()
  }
  useEffect(()=>{
    let alive=true
    const state=input.current, surface=canvas.current!
    const lostContext=()=>{if(alive)setLost(true)}
    const restored=()=>{if(alive)setLost(false)}
    const move=(e:PointerEvent)=>{
      if(state.reduced || state.dragging || e.pointerType!=='mouse')return
      state.x=e.clientX/window.innerWidth-.5
      state.y=e.clientY/window.innerHeight-.5
    }
    const scroll=()=>{
      state.scroll=simple?0:Math.min(1,Math.max(0,window.scrollY/window.innerHeight))
      host.current?.style.setProperty('--travel',String(state.reduced?0:state.scroll))
    }
    const reset=()=>{ state.x=state.y=0 }
    surface.addEventListener('webglcontextlost',lostContext)
    surface.addEventListener('webglcontextrestored',restored)
    window.addEventListener('pointermove',move,{passive:true})
    window.addEventListener('scroll',scroll,{passive:true})
    document.documentElement.addEventListener('pointerleave',reset)
    scroll()
    import('./renderer').then(({createSculpture})=>{
      if(alive)engine.current=createSculpture(surface,state,()=>setLoaded(true))
    }).catch(lostContext)
    return ()=>{
      alive=false
      window.removeEventListener('pointermove',move)
      window.removeEventListener('scroll',scroll)
      document.documentElement.removeEventListener('pointerleave',reset)
      surface.removeEventListener('webglcontextlost',lostContext)
      surface.removeEventListener('webglcontextrestored',restored)
      engine.current?.destroy();engine.current=null
    }
  },[simple])
  const stop=()=>{
    input.current.dragging=false
    setGrab(false)
  }
  return <>
    <div className={'sculpture form-'+index+(grab?' grabbed':'')} ref={host}>
      <div className="sculpture-glow"/>
      <div className={'sculpture-canvas'+(loaded&&!lost?' rendered':'')}>
        {(!loaded||lost)&&<img className="form-poster" src={asset('/forms/'+index+'.webp')} alt="" fetchPriority="high"/>}
        <canvas ref={canvas} tabIndex={0} role="group" aria-roledescription="3D model"
          aria-label={forms[index]+'. Drag to rotate. Use arrow keys to turn, Enter to change the form.'}
          onPointerEnter={e=>{if(e.pointerType==='mouse')setHint(true)}}
          onPointerLeave={()=>setHint(false)}
          onPointerDown={e=>{
            if(e.button!==0)return
            e.currentTarget.setPointerCapture(e.pointerId)
            const s=input.current
            s.dragging=true
            start.current=[e.clientX,e.clientY,s.dragX,s.dragY]
            setGrab(true)
          }}
          onPointerMove={e=>{
            const s=input.current
            if(!s.dragging)return
            const [x,y,a,b]=start.current
            s.dragX=a+(e.clientX-x)*.009
            s.dragY=b+(e.clientY-y)*.009
            engine.current?.invalidate()
          }}
          onPointerUp={e=>{
            if(input.current.dragging && Math.hypot(e.clientX-start.current[0],e.clientY-start.current[1])<6){
              if(lost||reduced){switchTo(1)}
              else input.current.pulse=1
            }
            stop()
          }} onPointerCancel={stop} onLostPointerCapture={stop}
          onKeyDown={e=>{
            const s=input.current
            if(e.key==='ArrowLeft')s.dragX-=.35
            else if(e.key==='ArrowRight')s.dragX+=.35
            else if(e.key==='ArrowUp')s.dragY-=.35
            else if(e.key==='ArrowDown')s.dragY+=.35
            else if(e.key==='Enter'||e.key===' ')switchTo(1)
            else return
            e.preventDefault();engine.current?.invalidate()
          }}/>
      </div>
      {hint && !grab && !lost && <span className="drag-hint mono"><MoveHorizontal size={15}/> Drag to rotate</span>}
    </div>
    {!simple&&<div className="form-selector">
      <div className="form-name mono" aria-live="polite"><span className="form-count"><Counter value={index+1}/><i>/</i><span>{pad(forms.length)}</span></span>
        <span className="form-divider"/><span key={index} className="form-title">{forms[index]}</span></div>
      <div className="form-controls">
        <Magnetic><button className="round" aria-label="Previous sculpture" onClick={()=>switchTo(-1)}><ArrowLeft size={19}/></button></Magnetic>
        <Magnetic><button className="round" aria-label="Next sculpture" onClick={()=>switchTo(1)}><ArrowRight size={19}/></button></Magnetic>
      </div>
    </div>}
  </>
}
