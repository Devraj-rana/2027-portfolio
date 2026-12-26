import {useEffect, useRef, useState} from 'react'
import {ArrowDown, ArrowUp, Moon, Sun} from 'lucide-react'
import {useApp} from '../ui'
import {clamp,drawSunset,drawPour} from './draw'

export function ScrollStudy({sunset}:{sunset:boolean}){
  const scene=useRef<HTMLCanvasElement>(null)
  const {reduced}=useApp()
  const [progress,setProgress]=useState(sunset?.56:.44)
  const desired=useRef(progress)
  const drag=useRef<[number,number]|null>(null)
  const repaint=useRef(()=>{})
  function adjust(t:number){
    desired.current=clamp(t)
    setProgress(desired.current)
    repaint.current()
  }
  useEffect(()=>{
    const canvas=scene.current!,ctx=canvas.getContext('2d')!
    let frame=0,last=0,time=0,current=desired.current,speed=0,visible=false
    let width=1,height=1
    function invalidate(){
      if(!document.hidden&&visible&&!frame)frame=requestAnimationFrame(draw)
    }
    repaint.current=invalidate
    function draw(ts:number){
      frame=0
      if(!visible||document.hidden)return
      const dt=last?Math.min((ts-last)/1000,.06):.017
      last=ts
      if(!reduced)time+=dt
      const diff=desired.current-current
      speed+=(Math.min(1,Math.max(-1,diff*9.7))-speed)*(1-Math.exp(-5.6*dt))
      current+=diff*(reduced?1:1-Math.exp(-6.2*dt))
      if(sunset)drawSunset(ctx,width,height,current,time)
      else drawPour(ctx,width,height,current,time,reduced?0:speed)
      if(!reduced)invalidate()
    }
    function resize(){
      width=canvas.clientWidth;height=canvas.clientHeight
      const d=Math.min(window.devicePixelRatio,1.7)
      canvas.width=Math.round(width*d);canvas.height=Math.round(height*d)
      ctx.setTransform(d,0,0,d,0,0);invalidate()
    }
    function scroll(e:WheelEvent){
      if(e.ctrlKey||Math.abs(e.deltaY)<Math.abs(e.deltaX))return
      const next=clamp(desired.current+e.deltaY*(e.deltaMode===1?.028:e.deltaMode===2?.44:.00091))
      if(next===desired.current)return
      e.preventDefault();e.stopPropagation()
      adjust(next)
    }
    const watch=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;last=0;invalidate()})
    watch.observe(canvas)
    const size=new ResizeObserver(resize)
    size.observe(canvas)
    canvas.addEventListener('wheel',scroll,{passive:false})
    document.addEventListener('visibilitychange',invalidate)
    resize()
    return ()=>{
      cancelAnimationFrame(frame)
      canvas.removeEventListener('wheel',scroll)
      document.removeEventListener('visibilitychange',invalidate)
      size.disconnect();watch.disconnect();repaint.current=()=>{}
    }
  },[sunset,reduced])
  return <div className="scroll-study">
    <canvas ref={scene} aria-label={sunset?'Sky from day to night':'Liquid filling the frame'} role="img"
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current=[e.clientY,desired.current]}}
      onPointerMove={e=>{
        if(!drag.current)return
        const delta=(drag.current[0]-e.clientY)/e.currentTarget.clientHeight
        adjust(drag.current[1]+delta*1.26)
      }}
      onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}}/>
    <div className="study-slider">
      <button aria-label={sunset?'Daylight':'Empty'} onClick={()=>adjust(0)}>{sunset?<Sun size={17}/>:<ArrowDown size={17}/>}</button>
      <input type="range" min={0} max={100} step={1} value={Math.round(progress*100)} aria-label={sunset?'Sunset position':'Fill level'} onChange={e=>adjust(+e.target.value/100)}/>
      <button aria-label={sunset?'Night':'Fill'} onClick={()=>adjust(1)}>{sunset?<Moon size={16}/>:<ArrowUp size={17}/>}</button>
    </div>
  </div>
}
