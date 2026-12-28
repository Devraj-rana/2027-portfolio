import {useEffect,useRef} from 'react'
import {ArrowUp} from 'lucide-react'
import {clamp,drawPour} from './lab/draw'
import {sunsetOrbit} from './scene/sunset'
import {useApp} from './appContext'
import './styles/scroll-art.css'

/** The progress gauge sleeps between scrolls. The sunset runs only in view. */
export function ScrollArt({gauge=false}:{gauge?:boolean}){
  const canvas=useRef<HTMLCanvasElement>(null)
  const {path,reduced,scrollTo}=useApp()
  useEffect(()=>{
    const surface=canvas.current!
    const ctx=surface.getContext('2d')
    if(!ctx)return
    const host=surface.parentElement!
    let active=gauge,frame=0,last=0,level=0,impulse=0,animating=false
    let orbit:ReturnType<typeof sunsetOrbit>|undefined
    let px=0,py=0,x=0,y=0,time=0
    const follow=(e:PointerEvent)=>{
      if(e.pointerType!=='mouse')return
      const box=host.getBoundingClientRect()
      px=(e.clientX-box.left)/box.width*2-1
      py=(e.clientY-box.top)/box.height*2-1
    }
    const center=()=>{px=0;py=0}
    const draw=(now:number)=>{
      frame=0
      if(!active||document.hidden)return
      const h=window.innerHeight
      const rect=surface.getBoundingClientRect()
      const width=surface.width,height=surface.height
      if(!width||!height||width<2||height<4)return
      if(!gauge){
        if(!reduced&&now-last<38){queue();return}
        const t=reduced?1:clamp((h-rect.top)/Math.min(rect.height,h))
        if(!reduced){
          time+=Math.min(.08,(now-last)*.001)
          x+=(px-x)*.12;y+=(py-y)*.12
          last=now
          queue()
        }
        orbit??=sunsetOrbit(ctx,width,height)
        orbit(t,time,x,y)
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
    if(!gauge){
      observer.observe(surface)
      if(!reduced){
        host.addEventListener('pointermove',follow)
        host.addEventListener('pointerleave',center)
      }
    }
    const size=new ResizeObserver(()=>{
      const r=surface.getBoundingClientRect()
      const dpr=gauge?2:Math.min(1.25,devicePixelRatio,980/r.width)
      const w=Math.round(r.width*dpr),h=Math.round(r.height*dpr)
      if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h;orbit=undefined}
      queue()
    })
    size.observe(surface)
    if(gauge)size.observe(document.body)
    document.addEventListener('visibilitychange',queue)
    if(gauge)window.addEventListener('scroll',queue,{passive:true})
    queue()
    return ()=>{
      observer.disconnect();size.disconnect()
      host.removeEventListener('pointermove',follow)
      host.removeEventListener('pointerleave',center)
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange',queue)
      window.removeEventListener('scroll',queue)
    }
  },[gauge,reduced,path])
  return gauge?<button className="pour" aria-label="Scroll to top" onClick={()=>scrollTo(0)}>
    <canvas ref={canvas} aria-hidden="true"/><ArrowUp size={18}/>
  </button>:<canvas className="sunset" ref={canvas} aria-hidden="true"/>
}
