/** Each stop has a stable place in the document for deep links and browser Back. */
export const stops = ['Intro','About','Work','Contact'] as const
export const aboutBeats=3
export const workStart=aboutBeats+1
export const compactQuery='(max-width: 760px) and (max-aspect-ratio: 6/5), (max-aspect-ratio: 9/10)'
export function itinerary(total:number,compact:boolean){
  const perPage=compact?1:2
  const pages=Math.ceil(total/perPage)
  const last=workStart+pages
  return {perPage,pages,last,anchors:[0,1,workStart,last]}
}
export type RoutePlan=ReturnType<typeof itinerary>
export type SceneBookmark={index:number;compact:boolean}

export function restoreScene(total:number,saved:SceneBookmark,compact:boolean){
  const past=itinerary(total,saved.compact),next=itinerary(total,compact)
  if(saved.index>=past.last)return next.last
  if(saved.index<workStart)return saved.index
  const project=(saved.index-workStart)*past.perPage
  return workStart+Math.floor(project/next.perPage)
}
export function chapter(index:number,last:number){
  return index>=last?3:index>=workStart?2:index>=1?1:0
}
export const clamp=(x:number,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x))
export function shape(index:number,last:number){
  return index>=last?5:Math.min(4,index)
}
export type FlightFrame={from:number;to:number;mix:number;place:number;index:number;speed:number}
export function sample(from:number,to:number,t:number,last:number):FlightFrame{
  const mix=clamp(t),place=from+(to-from)*mix
  const index=mix<.5?from:to
  return {from:shape(from,last),to:shape(to,last),mix,place,index,
    speed:from===to?0:Math.sin(mix*Math.PI)}
}

// The same fractional position drives the document, GPU and progress control.
export function wheelTravel(delta:number,pitch:number){
  return clamp(delta/clamp(.94*pitch,340,485),-.58,.58)
}
export function settleAt(start:number,goal:number,last:number){
  const nearest=Math.round(start)
  const distance=goal-nearest
  // A single wheel notch should complete a move. A reversal can bring it back.
  const continuing=distance*(goal-start)>0
  if(continuing&&Math.abs(distance)>=.105&&Math.abs(distance)<.5){
    return clamp(nearest+Math.sign(distance),0,last)
  }
  return clamp(Math.round(goal),0,last)
}

export function startFlight(track:HTMLElement,plan:RoutePlan,initial:number,reduced:boolean,
  update:(frame:FlightFrame)=>void){
  const {last}=plan
  const stage=track.firstElementChild as HTMLElement
  let position=initial,destination=initial,raf=0,lastEvent=-Infinity
  let timer=0,scrollExpected=-1,wheelStart=0,wheelGoal=0,wheeling=false,previous=0
  let drag:{id:number;x:number;y:number;base:number;moved:boolean;distance:number}|null=null
  const pitch=()=>Math.max(1,(track.offsetHeight-stage.offsetHeight)/last)
  let unit=pitch()
  const write=(v:number)=>{
    position=clamp(v,0,last)
    scrollExpected=Math.round(position*unit)
    window.scrollTo(0,scrollExpected)
  }
  const paint=(at:number)=>{
    const low=Math.floor(at),hi=Math.min(low+1,last)
    update(sample(low,hi,at-low,last))
  }
  const cancel=()=>{
    clearTimeout(timer)
    cancelAnimationFrame(raf)
    raf=0
    wheeling=false
  }
  const go=(value:number,settling=false)=>{
    cancel()
    const target=destination=clamp(Math.round(value),0,last)
    const origin=position
    const from=Math.round(origin)
    const distance=Math.abs(target-origin)
    const finish=()=>{
      raf=0
      write(target)
      update(sample(target,target,1,last))
    }
    if(reduced||distance<.002){finish();return}
    const start=performance.now()
    const duration=settling?150+340*distance:Math.min(840,400+distance*160)
    const tick=(now:number)=>{
      const t=clamp((now-start)/duration)
      if(t>=1){finish();return}
      const p=settling?t*(.78+t*(1.44-1.22*t)):t*t*(3-2*t)
      write(origin+(target-origin)*p)
      if(distance<=1.001)paint(position)
      else update(sample(from,target,p,last))
      raf=requestAnimationFrame(tick)
    }
    raf=requestAnimationFrame(tick)
  }
  const next=(delta:number)=>go(destination+delta)
  const scroll=()=>{
    if(Math.abs(window.scrollY-scrollExpected)<2||drag)return
    cancel()
    scrollExpected=window.scrollY
    position=clamp(scrollExpected/unit,0,last)
    destination=Math.round(position)
    paint(reduced?destination:position)
    timer=window.setTimeout(()=>go(destination,true),125)
  }
  const blocked=()=>!!document.querySelector('dialog:modal,.passage')
  const glide=(now:number)=>{
    const step=1-Math.exp(-clamp(now-previous,1,80)/75)
    previous=now
    write(position+(wheelGoal-position)*step)
    paint(position)
    if(now-lastEvent>=125){
      go(settleAt(wheelStart,wheelGoal,last),true)
      return
    }
    raf=requestAnimationFrame(glide)
  }
  const wheel=(e:WheelEvent)=>{
    if(e.ctrlKey||e.metaKey||blocked()||drag)return
    const delta=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode===1?18:e.deltaMode===2?unit:1)
    if(!delta)return
    e.preventDefault()
    const now=performance.now()
    if(reduced){
      if(now-lastEvent>=230){lastEvent=now;next(Math.sign(delta))}
      return
    }
    if(!wheeling){
      cancel()
      wheeling=true
      wheelStart=wheelGoal=position
      previous=now-12
      raf=requestAnimationFrame(glide)
    }
    lastEvent=now
    // Bound the distance ahead of the camera so a flick cannot skip the portfolio.
    const nextGoal=wheelGoal+wheelTravel(delta,unit)
    wheelGoal=clamp(nextGoal,Math.max(0,position-1.18),Math.min(last,position+1.18))
    destination=settleAt(wheelStart,wheelGoal,last)
  }
  const key=(e:KeyboardEvent)=>{
    if(blocked()||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return
    if(e.key==='Escape'&&raf){
      cancel()
      write(destination)
      update(sample(destination,destination,1,last))
      e.preventDefault()
      return
    }
    const target=e.target as Element
    if(target.closest('textarea,input,select,[contenteditable]'))return
    if(e.key===' '&&target.closest('button,a'))return
    const back=['ArrowUp','ArrowLeft','PageUp'].includes(e.key)
    if(back||['ArrowDown','ArrowRight','PageDown',' '].includes(e.key))next(back||e.shiftKey?-1:1)
    else if(e.key==='Home')go(0)
    else if(e.key==='End')go(last)
    else return
    e.preventDefault()
  }
  const down=(e:PointerEvent)=>{
    if(!e.isPrimary||e.button!==0||blocked())return
    const target=e.target as Element
    if(target.closest('button,input,[data-control]')||(target.closest('a')&&!target.closest('.exhibit')))return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,base:position,moved:false,distance:0}
  }
  const move=(e:PointerEvent)=>{
    if(!drag||drag.id!==e.pointerId)return
    const dx=drag.x-e.clientX,dy=drag.y-e.clientY
    const d=Math.abs(dx)>Math.abs(dy)?dx:dy
    if(!drag.moved&&Math.abs(d)<7)return
    if(!drag.moved){
      cancel()
      drag.moved=true
      drag.base=position
      stage.setPointerCapture(e.pointerId)
      stage.dataset.dragging='true'
    }
    drag.distance=d
    if(reduced)return
    write(drag.base+clamp(d/Math.max(130,Math.min(stage.clientHeight,stage.clientWidth)*.45),-1,1))
    paint(position)
  }
  const up=(e:PointerEvent)=>{
    if(!drag||e.pointerId!==drag.id)return
    const {base,distance,moved}=drag
    drag=null
    delete stage.dataset.dragging
    if(moved){
      const target=Math.abs(distance)>38?Math.round(base)+Math.sign(distance):Math.round(base)
      go(e.type==='pointercancel'?Math.round(position):target,true)
    }
    else if(e.type==='pointerup')stage.dispatchEvent(new CustomEvent('dr-pulse',{detail:[e.clientX,e.clientY]}))
  }
  const resize=()=>{
    unit=pitch()
    write(position)
  }
  const abort=new AbortController()
  const {signal}=abort
  stage.addEventListener('wheel',wheel,{passive:false,signal})
  stage.addEventListener('dragstart',e=>e.preventDefault(),{signal})
  stage.addEventListener('pointerdown',down,{signal})
  stage.addEventListener('pointermove',move,{signal})
  stage.addEventListener('pointerup',up,{signal})
  stage.addEventListener('pointercancel',up,{signal})
  window.addEventListener('keydown',key,{signal})
  window.addEventListener('resize',resize,{signal})
  window.addEventListener('scroll',scroll,{signal,passive:true})
  write(initial)
  update(sample(initial,initial,1,last))
  return {go,next,dispose(){cancel();abort.abort();delete stage.dataset.dragging}}
}
