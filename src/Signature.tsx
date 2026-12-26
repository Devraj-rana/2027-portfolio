import {useEffect,useRef} from 'react'
import {profile} from './content'
import {useApp,varStyle} from './ui'
import {nameLine} from './nameMotion'

const [first,...rest]=profile.name.split(' ')
const rows=[first,rest.join(' ')+'.']
const clamp=(x:number)=>Math.min(1,Math.max(0,x))
const gestureMs=1030

export function Signature({shape,pulse}:{shape:number;pulse:()=>void}){
  const {reduced}=useApp()
  const button=useRef<HTMLButtonElement>(null)
  const impulse=useRef(()=>{})
  const lastShape=useRef(shape)
  useEffect(()=>{
    if(lastShape.current!==shape)impulse.current()
    lastShape.current=shape
  },[shape])
  useEffect(()=>{
    if(reduced)return
    const target=button.current!
    const hero=target.closest<HTMLElement>('.hero')!
    const lines=Array.from(target.querySelectorAll<HTMLElement>('.display-line')).map(line=>{
      const cells=Array.from(line.querySelectorAll<HTMLElement>('.glyph'))
      const letters=cells.map(cell=>cell.firstElementChild as HTMLElement)
      return {line,cells,letters,widths:[] as number[],width:1,y:0}
    })
    const glow=target.querySelector<HTMLElement>('.signature-glow')!
    let visible=false,frame=0,idleTimer=0,previous=0,em=1
    let pointerX=0,pointerY=0,heat=0,x=0,y=0,power=0
    let strikeAt=-Infinity,idleAt=-Infinity
    let scroll=0
    const invalidate=()=>{
      if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(draw)
    }
    const idle=()=>{
      idleTimer=0
      idleAt=performance.now()
      invalidate()
    }
    const schedule=(ms=4900)=>{
      clearTimeout(idleTimer)
      if(visible&&!document.hidden)idleTimer=window.setTimeout(idle,ms)
    }
    const measure=()=>{
      em=parseFloat(getComputedStyle(target).fontSize)
      for(const row of lines){
        row.widths=row.cells.map(c=>c.offsetWidth)
        row.width=row.widths.reduce((a,b)=>a+b,0)||1
        row.y=row.line.offsetTop+em*.486
      }
      invalidate()
    }
    const move=(event:PointerEvent)=>{
      if(event.pointerType==='touch'||!visible)return
      const box=target.getBoundingClientRect()
      pointerX=event.clientX-box.left
      pointerY=event.clientY-box.top
      const outside=Math.hypot(Math.max(-pointerX,pointerX-box.width,0),Math.max(-pointerY,pointerY-box.height,0))
      const next=clamp(1-outside/(em*.88))
      if(next>0&&heat===0){x=pointerX;y=pointerY}
      if(next||heat){heat=next;invalidate()}
    }
    const leave=()=>{heat=0;invalidate()}
    const onScroll=()=>{
      scroll=clamp(window.scrollY/Math.max(innerHeight,hero.clientHeight))
      heat=0
      invalidate()
    }
    impulse.current=()=>{
      strikeAt=performance.now()
      idleAt=-Infinity
      schedule()
      invalidate()
    }
    function draw(now:number){
      frame=0
      if(!visible||document.hidden)return
      const dt=previous?Math.min(.07,(now-previous)*.001):.016
      previous=now
      const ease=1-Math.exp(-dt*18)
      power+=(heat-power)*(1-Math.exp(-dt*(heat>power?13:9)))
      if(Math.abs(heat-power)<.002)power=heat
      x+=(pointerX-x)*ease
      y+=(pointerY-y)*ease
      const burst=clamp((now-strikeAt)/gestureMs)
      const drift=clamp((now-idleAt)/2570)
      const inWave=burst<1||drift<1
      const glint=Math.sin(Math.PI*burst)
      const breath=Math.sin(Math.PI*drift)*.15
      glow.style.opacity=Math.min(1,power*.92+glint*.8+breath).toFixed(3)
      const glowX=power?x:(burst<1?burst:drift)*lines[0].width
      const glowY=power?y:em*(.48+burst*.75)
      glow.style.transform='translate3d('+glowX.toFixed(1)+'px,'+glowY.toFixed(1)+'px,0)'
      lines.forEach(({widths,letters,width,y:mid},i)=>{
        const focus=power*Math.exp(-(((y-mid)/(em*.705))**2))
        const values=nameLine(widths,i,x/width,focus,burst,drift,scroll)
        values.forEach(({weight,stretch,offset,lift,tilt},j)=>{
          const ink=letters[j].style
          ink.fontWeight=String(Math.round(weight/4)*4)
          ink.transform='translate3d('+offset.toFixed(2)+'px,'+lift.toFixed(4)+'em,0) rotate('+tilt.toFixed(2)+'deg) scaleX('+stretch.toFixed(4)+')'
        })
      })
      if(heat!==power||power>0&&Math.hypot(x-pointerX,y-pointerY)>.2||inWave)invalidate()
      else if(!idleTimer)schedule()
    }
    const watch=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting
      if(visible){measure();onScroll();schedule(document.documentElement.dataset.intro?3770:1050)}
      else {clearTimeout(idleTimer);previous=0;heat=power=0}
    })
    const size=new ResizeObserver(measure)
    watch.observe(target)
    size.observe(target)
    const wake=()=>{
      if(document.hidden){clearTimeout(idleTimer);heat=0}
      else{invalidate();schedule()}
    }
    hero.addEventListener('pointermove',move,{passive:true})
    hero.addEventListener('pointerleave',leave)
    window.addEventListener('blur',leave)
    window.addEventListener('scroll',onScroll,{passive:true})
    document.addEventListener('visibilitychange',wake)
    return ()=>{
      watch.disconnect();size.disconnect();cancelAnimationFrame(frame);clearTimeout(idleTimer)
      hero.removeEventListener('pointermove',move)
      hero.removeEventListener('pointerleave',leave)
      window.removeEventListener('blur',leave)
      window.removeEventListener('scroll',onScroll)
      document.removeEventListener('visibilitychange',wake)
      impulse.current=()=>{}
      glow.removeAttribute('style')
      for(const {letters} of lines)letters.forEach(el=>el.removeAttribute('style'))
    }
  },[reduced])
  return <h1 className="hero-title" aria-label={profile.name}>
    <button ref={button} className="signature" type="button" aria-label={'Animate '+profile.name}
      disabled={reduced} onClick={()=>{impulse.current();pulse()}}>
      <span className="signature-glow" aria-hidden="true"/>
      {rows.map((line,i)=><span key={line} aria-hidden="true" className={'display-line'+(i?' second':'')}>
        {Array.from(line).map((c,j)=><span className={'glyph'+(c==='.'?' accent':'')} key={j}
          style={varStyle({'--g':j,'--order':j+i*3})}><span className="letter-ink">{c}</span></span>)}
        {i===0?' ':null}
      </span>)}
    </button>
  </h1>
}
