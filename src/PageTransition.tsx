import {useCallback, useEffect, useRef, useState} from 'react'
import {getRoute} from './routes'
import {useMountLayout, varStyle} from './ui'

// Keep the sheet, letter stagger and fallback timers on the same timeline.
const coverMs=280, holdMs=65, releaseMs=355, fallbackMs=160
type Journey = {id:number, label:string, back:boolean, change:()=>void}

// The animation runs outside the route tree. There is no screenshot of the
// outgoing page, so playing video and WebGL can keep rendering during the wipe.
export function usePageTransition(reduced:boolean){
  const [journey,setJourney]=useState<Journey>()
  const sequence=useRef(0)
  const panel=useRef<HTMLDivElement>(null)
  const cancel=useCallback(()=>{
    ++sequence.current
    setJourney(undefined)
  },[])
  const travel=useCallback((destination:string,back:boolean,change:()=>void)=>{
    const id=++sequence.current
    if(reduced||document.hidden||!Element.prototype.animate){
      setJourney(undefined)
      change()
      return
    }
    const label=getRoute(destination).label
    setJourney({id,label,back,change})
  },[reduced])

  useMountLayout(()=>{
    if(!journey||!panel.current)return
    const {id,change,back}=journey
    const sheet=panel.current
    const dir=back?-1:1
    const offset=(y:number)=>'translate3d(0,'+y*dir+'%,0)'
    let switched=false
    let timer=0
    let animation:Animation|undefined
    function finish(){
      if(sequence.current!==id)return
      window.clearTimeout(timer)
      if(!switched){switched=true;change()}
      setJourney(undefined)
    }
    function midway(){
      if(switched||sequence.current!==id)return
      switched=true
      window.clearTimeout(timer)
      change()
      if(document.hidden||sequence.current!==id){finish();return}
      animation?.cancel()
      animation=sheet.animate([{transform:offset(0)},{transform:offset(-103)}],{
        duration:releaseMs,delay:holdMs,easing:'cubic-bezier(.72,0,.18,1)',fill:'both',
      })
      animation.onfinish=finish
      timer=window.setTimeout(finish,holdMs+releaseMs+fallbackMs)
    }
    const visibility=()=>{if(document.hidden)finish()}
    const skip=(event:KeyboardEvent)=>{
      if(event.key!=='Escape'||event.defaultPrevented)return
      event.preventDefault()
      finish()
    }
    if(reduced){timer=window.setTimeout(finish,0)}
    else{
      animation=sheet.animate([{transform:offset(103)},{transform:offset(0)}],{
        duration:coverMs,easing:'cubic-bezier(.65,.02,.22,1)',fill:'both',
      })
      animation.onfinish=midway
      timer=window.setTimeout(midway,coverMs+fallbackMs)
    }
    document.addEventListener('visibilitychange',visibility)
    document.addEventListener('keydown',skip)
    return ()=>{
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange',visibility)
      document.removeEventListener('keydown',skip)
      animation?.cancel()
    }
  },[journey,reduced])

  const overlay=journey&&<div key={journey.id} className="passage" aria-hidden="true"
      style={varStyle({'--dir':journey.back?-1:1,'--length':journey.label.length,'--duration':(coverMs+holdMs+releaseMs)+'ms'})}>
    <div ref={panel} className="passage-sheet"/>
    <div className="passage-label">
      {Array.from(journey.label+'.').map((letter,i)=><span key={i}
        style={varStyle({'--step':i/journey.label.length})}>{letter===' '?'\u00a0':letter}</span>)}
    </div>
  </div>
  return {travel,overlay,cancel}
}

// Native buttons, links and labels all respond to keyboard activation as well
// as touch. Animate the individual scale property to preserve magnetic offsets.
export function useActionMotion(reduced:boolean){
  useEffect(()=>{
    if(reduced||!Element.prototype.animate)return
    const running=new Map<HTMLElement,Animation>()
    function play(el:HTMLElement,frames:Keyframe[],duration:number){
      running.get(el)?.cancel()
      const animation=el.animate(frames,{duration,easing:'cubic-bezier(.21,.58,.27,1)'})
      running.set(el,animation)
      animation.onfinish=()=>running.delete(el)
    }
    function press(event:MouseEvent){
      if(!(event.target instanceof Element)||event.button!==0)return
      const el=event.target.closest<HTMLElement>('button, a, .topic-row label, .reference-actions label')
      if(!el||el.matches(':disabled, .signature, .skip, .book-page')||event.target.matches('input[type="radio"]'))return
      const wide=el.offsetWidth>255
      play(el,[{scale:'1'},{scale:wide?'.983':'.925',offset:.24},
        {scale:wide?'1.005':'1.027',offset:.62},{scale:'1'}],345)
    }
    function invalid(event:Event){
      const el=event.target
      if(!(el instanceof HTMLElement)||!el.matches('.brief-form :invalid'))return
      play(el,[0,-5,4,-3,2,0].map(x=>({translate:x+'px 0'})),360)
    }
    document.addEventListener('click',press,true)
    document.addEventListener('invalid',invalid,true)
    return ()=>{
      document.removeEventListener('click',press,true)
      document.removeEventListener('invalid',invalid,true)
      running.forEach(animation=>animation.cancel())
    }
  },[reduced])
}
