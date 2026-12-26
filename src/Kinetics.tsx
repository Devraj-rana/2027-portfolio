import {useEffect,useRef} from 'react'
import {useApp} from './ui'

const alphabet='ABCDEFHKMNPQRUVWXYZ123456789*<>+%'
export function Decode({text}:{text:string}){
  const ref=useRef<HTMLSpanElement>(null)
  const {reduced}=useApp()
  useEffect(()=>{
    if(reduced)return
    const el=ref.current!
    let id=0, start=0, last=-1
    const paint=(now:number)=>{
      if(!start)start=now
      const t=(now-start)/690
      const step=Math.floor(t*17)
      if(step!==last){
        last=step
        el.textContent=Array.from(text).map((c,i)=>i/text.length<=t*1.35-.24||c===' '?c:alphabet[(i*9+step*13)%alphabet.length]).join('')
      }
      if(t<1)id=requestAnimationFrame(paint)
      else el.textContent=text
    }
    const play=()=>{
      cancelAnimationFrame(id)
      start=0;last=-1
      id=requestAnimationFrame(paint)
    }
    const observer=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting){play();observer.disconnect()}
    })
    observer.observe(el)
    el.addEventListener('pointerenter',play)
    return ()=>{cancelAnimationFrame(id);observer.disconnect();el.removeEventListener('pointerenter',play);el.textContent=text}
  },[text,reduced])
  return <span className="decode"><span>{text}</span><span aria-hidden="true" ref={ref}>{text}</span></span>
}

export function Counter({value,width=2}:{value:number;width?:number}){
  const digits=String(value).padStart(width,'0')
  return <span className="odometer">
    <span className="sr-only">{digits}</span>
    {digits.split('').map((c,i)=><span className="odometer-slot" aria-hidden="true" key={i}>
      <span style={{transform:'translateY(-'+c+'em)'}}>0<br/>1<br/>2<br/>3<br/>4<br/>5<br/>6<br/>7<br/>8<br/>9</span>
    </span>)}
  </span>
}
