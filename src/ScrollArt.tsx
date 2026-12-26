import {useEffect,useRef} from 'react'
import {ArrowUp} from 'lucide-react'
import {clamp,drawPour,drawSunset} from './lab/draw'
import {useApp} from './ui'
import './styles/scroll-art.css'

/** Paint only while the visitor scrolls or while a wave is settling. */
export function ScrollArt({gauge=false}:{gauge?:boolean}){
  const canvas=useRef<HTMLCanvasElement>(null)
  const {path,reduced,scrollTo}=useApp()
  useEffect(()=>{
    const surface=canvas.current!
    const ctx=surface.getContext('2d')
    if(!ctx)return
    const host=surface.parentElement!
    let active=gauge,frame=0,last=0,level=0,impulse=0,animating=false
    const draw=(now:number)=>{
      frame=0
      if(!active||document.hidden)return
      const h=window.innerHeight
      const rect=surface.getBoundingClientRect()
      const width=surface.width,height=surface.height
      if(!width||!height)return
      if(!gauge){
        const t=reduced?.61:.26+clamp((h-rect.top)/Math.min(rect.height,h))*.51
        drawSunset(ctx,width,height,t,t*28)
        return
      }
      const max=document.documentElement.scrollHeight-h
      const next=clamp(window.scrollY/Math.max(1,max))
      const show=max>h*.32&&window.scrollY>h*.64&&max-window.scrollY>135
      host.classList.toggle('pour-visible',show)
      if(!show){level=next;animating=false;return}
      const dt=Math.min(.065,Math.max(.004,(now-last)*.001))
      const amount=reduced?1:1-Math.exp(-dt*13)
      impulse+=(Math.min(.87,Math.max(-.72,(next-level)*15))-impulse)*amount
      level+=(next-level)*amount
      last=now
      drawPour(ctx,width,height,level,reduced?0:now*.001,impulse,true)
      animating=!reduced&&(Math.abs(next-level)>.0003||Math.abs(impulse)>.008)
      if(animating)queue()
    }
    const queue=()=>{if(!frame&&active&&!document.hidden)frame=requestAnimationFrame(draw)}
    const observer=new IntersectionObserver(([entry])=>{active=entry.isIntersecting;queue()})
    if(!gauge)observer.observe(surface)
    const size=new ResizeObserver(()=>{
      const r=surface.getBoundingClientRect()
      const dpr=gauge?2:Math.min(1.25,devicePixelRatio,980/r.width)
      const w=Math.round(r.width*dpr),h=Math.round(r.height*dpr)
      if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h}
      queue()
    })
    size.observe(surface)
    if(gauge)size.observe(document.body)
    document.addEventListener('visibilitychange',queue)
    window.addEventListener('scroll',queue,{passive:true})
    queue()
    return ()=>{
      observer.disconnect();size.disconnect()
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange',queue)
      window.removeEventListener('scroll',queue)
    }
  },[gauge,reduced,path])
  return gauge?<button className="pour" aria-label="Scroll to top" onClick={()=>scrollTo(0)}>
    <canvas ref={canvas} aria-hidden="true"/><ArrowUp size={18}/>
  </button>:<canvas className="sunset" ref={canvas} aria-hidden="true"/>
}
