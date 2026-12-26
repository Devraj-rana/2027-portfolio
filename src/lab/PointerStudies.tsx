import {useEffect, useRef, useState, type KeyboardEvent, type PointerEvent} from 'react'
import {Lock, MousePointer2} from 'lucide-react'
import {art,profile} from '../content'
import {asset} from '../runtime'
import {Asterisk, useApp,varStyle} from '../ui'
import {clamp} from './draw'

function cursor(e:PointerEvent<HTMLElement>){
  const r=e.currentTarget.getBoundingClientRect()
  return {x:clamp((e.clientX-r.x)/r.width),y:clamp((e.clientY-r.y)/r.height)}
}
function keyboard(e:KeyboardEvent,x:number,y:number,action:()=>void){
  if(e.key==='ArrowLeft')x-=.08
  else if(e.key==='ArrowRight')x+=.08
  else if(e.key==='ArrowUp')y-=.08
  else if(e.key==='ArrowDown')y+=.08
  else if(e.key===' '||e.key==='Enter')action()
  else return
  e.preventDefault()
  return {x:clamp(x),y:clamp(y)}
}

export function Flashlight(){
  const [locked,setLock]=useState(false)
  const [point,setPoint]=useState({x:.62,y:.44})
  const [size,setSize]=useState(23)
  const start=useRef([0,0])
  return <div className="flash-study" style={varStyle({'--x':point.x*100+'%','--y':point.y*100+'%','--size':size+'cqmin'})}>
    <div className={'flash-surface'+(locked?' fixed':'')} tabIndex={0} role="button" aria-pressed={locked} aria-label="Flashlight. Press to pin the light. Move with the arrow keys."
      onPointerMove={e=>{if(!locked)setPoint(cursor(e))}}
      onPointerDown={e=>{start.current=[e.clientX,e.clientY];if(!locked)setPoint(cursor(e))}}
      onPointerUp={e=>{
        if(Math.hypot(e.clientX-start.current[0],e.clientY-start.current[1])<6){
          if(!locked)setPoint(cursor(e))
          setLock(!locked)
        }
      }}
      onKeyDown={e=>{
        const next=keyboard(e,point.x,point.y,()=>setLock(!locked))
        if(next)setPoint(next)
      }}>
      <div className="flash-ambient"/>
      <div className="flash-spot"/>
      <div className="flash-rim"/>
      {locked&&<span className="flash-lock mono"><Lock size={13}/> Pinned</span>}
    </div>
    <label className="study-slider mono">Beam
      <input type="range" min={10} max={75} aria-label="Light radius" value={size} onChange={e=>setSize(Number(e.target.value))}/>
    </label>
  </div>
}

const trailArt=[...art,'relay','passage','still','signal']
export function PhotoTrail(){
  const {reduced}=useApp()
  const surface=useRef<HTMLDivElement>(null)
  const prev=useRef({x:-1,y:-1,n:0})
  const start=useRef(false)
  function spawn(x:number,y:number,force=false){
    const el=surface.current!
    const w=el.clientWidth,h=el.clientHeight
    const prevPt=prev.current
    const dx=prevPt.n?(x-prevPt.x)*w:0,dy=prevPt.n?(y-prevPt.y)*h:0
    if(prevPt.n&&!force&&Math.hypot(dx,dy)<Math.max(39,Math.min(w,h)*.153))return
    if(!start.current){start.current=true;el.classList.add('trail-active')}
    const index=prevPt.n%trailArt.length
    const card=el.querySelectorAll<HTMLElement>('.instant')[index]
    const angle=Math.sin(prevPt.n*4.135)*15
    card.getAnimations().forEach(a=>a.cancel())
    card.style.zIndex=String(3+prevPt.n)
    card.style.left=x*100+'%'
    card.style.top=y*100+'%'
    if(reduced){
      for(const other of el.querySelectorAll<HTMLElement>('.instant'))other.style.opacity='0'
      card.style.opacity='1'
    }else{
      const tilt='rotate('+angle+'deg)'
      card.animate([
        {opacity:.12,transform:'translate('+(-dx*.36)+'px,'+(-dy*.36)+'px) '+tilt+' scale(.58)'},
        {opacity:1,transform:tilt+' scale(1.03)',offset:.14},
        {opacity:1,transform:tilt+' translateY(-4px) scale(1)',offset:.49},
        {opacity:0,transform:'translateY(62%) rotate('+(angle*1.55)+'deg) scale(.72)'}
      ],{duration:1250,easing:'cubic-bezier(.23,.48,.5,1)',fill:'forwards'})
    }
    prev.current={x,y,n:prevPt.n+1}
  }
  function draw(e:PointerEvent<HTMLDivElement>,force=false){
    const p=cursor(e)
    spawn(p.x,p.y,force)
  }
  return <div className="trail-area" ref={surface} tabIndex={0} role="button" aria-label="Photo trail. Use pointer, touch, arrows or Enter."
      onPointerMove={e=>draw(e)} onPointerDown={e=>draw(e,true)}
      onKeyDown={e=>{
        const p=prev.current
        if(e.key===' '||e.key==='Enter'){
          e.preventDefault()
          spawn(.5+.27*Math.sin(p.n*1.65),.5+.27*Math.cos(p.n*1.65),true)
          return
        }
        const next=keyboard(e,p.x<0?.5:p.x,p.y<0?.5:p.y,()=>{})
        if(next)spawn(next.x,next.y,true)
      }}>
    <div className="trail-base" aria-hidden="true"><Asterisk/>Wander</div>
    <div className="trail-fan" aria-hidden="true">
      {['signal','still','passage','relay'].map((src,i)=><img src={asset('/lab/'+src+'-sm.webp')} key={src} style={varStyle({'--i':i})} draggable={false} alt=""/>)}
    </div>
    {trailArt.map((src,i)=><img key={i} className="instant" draggable={false} src={asset('/lab/'+src+'-sm.webp')} alt=""/>)}
  </div>
}

export function FollowText(){
  const {reduced}=useApp()
  const root=useRef<HTMLDivElement>(null)
  const path=useRef<HTMLDivElement>(null)
  const target=useRef({x:.5,y:.5,active:false})
  const [phrase,setPhrase]=useState(profile.name.toUpperCase()+' ✳')
  const letters=Array.from(phrase||'✳')
  useEffect(()=>{
    const s=root.current!, holder=path.current!
    const spans=Array.from(holder.children) as HTMLElement[]
    const n=spans.length
    let points=spans.map(()=>({x:0,y:0})),frame=0,visible=false,last=0,time=0,step=0,w=0,h=0
    function resize(){
      w=s.clientWidth;h=s.clientHeight
      step=Math.min(w/(.96*n+2.8),h*.118)
      holder.style.fontSize=step*1.07+'px'
      points=points.map((_,i)=>({x:w*.5+(i-(n-1)/2)*step,y:h*.43}))
      update()
    }
    function update(){if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(draw)}
    function draw(t:number){
      frame=0
      if(!visible||document.hidden)return
      const dt=last?Math.min(.053,(t-last)/1000):.016
      last=t
      if(!reduced)time+=dt
      const pointer=target.current
      const moving=pointer.active
      const cx=moving?pointer.x*w:w*.5
      const cy=moving?pointer.y*h:h*.44
      const compact=moving?.85:1
      const space=step*compact
      const r=space*(n-1)/2+step*.68
      const center=Math.max(r,Math.min(w-r,cx))
      let largest=0
      for(let i=0;i<n;i++){
        const q=points[i],leading=points[Math.max(0,i-1)]
        const axis=i-(n-1)/2
        const alpha=reduced?1:1-Math.exp(-dt*15/(1+Math.abs(axis)*.18))
        const tx=center+axis*space
        const wave=Math.sin(i*4.8/n-time*2.1)
        const targetY=moving?cy+step*.38*wave:h*(.435+.105*wave)
        const ty=Math.max(step*.8,Math.min(h-step*.8-58,targetY))
        largest=Math.max(largest,Math.abs(tx-q.x)+Math.abs(ty-q.y))
        q.x+=(tx-q.x)*alpha
        q.y+=(ty-q.y)*alpha
        // Order the glyphs along a flexible baseline. Even a fast reversal must stay legible.
        if(i>0)q.x=Math.max(q.x,leading.x+step*.74)
        q.x=Math.min(q.x,w-step*(.6+(n-1-i)*.74))
        const rotation=!i?0:Math.atan2(q.y-leading.y,q.x-leading.x)
        const tilt=rotation>Math.PI*.5?rotation-Math.PI:rotation<-Math.PI*.5?rotation+Math.PI:rotation
        spans[i].style.transform='translate3d('+q.x+'px,'+q.y+'px,0) translate(-50%,-50%) rotate('+(tilt*.64)+'rad)'
      }
      if(!reduced||largest>.1)update()
    }
    const resizeObserver=new ResizeObserver(resize)
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;last=0;update()})
    observer.observe(s);resizeObserver.observe(s)
    s.addEventListener('pointermove',update)
    s.addEventListener('pointerleave',update)
    s.addEventListener('keydown',update)
    document.addEventListener('visibilitychange',update)
    resize()
    return ()=>{
      document.removeEventListener('visibilitychange',update)
      s.removeEventListener('pointermove',update);s.removeEventListener('pointerleave',update);s.removeEventListener('keydown',update)
      cancelAnimationFrame(frame);observer.disconnect();resizeObserver.disconnect()
    }
  },[phrase,reduced])
  return <div className="follow-study">
    <div className="follow-pad" ref={root} tabIndex={0} role="group" aria-label="Move text with the pointer or arrow keys"
      onPointerMove={e=>{target.current={...cursor(e),active:true}}}
      onPointerLeave={()=>{target.current.active=false}}
      onKeyDown={e=>{
        const next=keyboard(e,target.current.x,target.current.y,()=>{target.current.active=false})
        if(next && e.key.startsWith('Arrow'))target.current={...next,active:true}
      }}>
      <div className="follow-path" ref={path} aria-hidden="true">{letters.map((c,i)=><span key={i}>{c}</span>)}</div>
    </div>
    <label className="follow-edit"><MousePointer2 size={15}/><input value={phrase} maxLength={24} aria-label="Change the following text" placeholder="Type a phrase" onChange={e=>setPhrase(e.currentTarget.value)}/></label>
  </div>
}
