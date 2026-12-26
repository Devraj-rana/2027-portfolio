// Positions are computed from the layout boxes. Their children animate instead
// so transforms can never feed back into the scroll measurement.
const unit=(v:number)=>Math.min(1,Math.max(0,v))
export function smoothRange(v:number,start=0,end=1){
  const t=unit((v-start)/(end-start))
  return t*t*(3-2*t)
}
export function sceneState(kind:string,top:number,size:number,viewport:number){
  const height=Math.max(1,viewport)
  const distance=Math.max(-1,Math.min(1,(2*top+size-height)/(height+size)))
  const inView=1-top/height
  const style:Record<string,number>={}
  switch(kind){
    case 'hero':
      style.progress=unit(-top/height)
      break
    case 'work':
      style.arrival=smoothRange(inView,.015,.73)
      break
    case 'project':
      style.arrival=smoothRange(inView,-.05,.47)
      style.depth=distance
      break
    case 'portal':
      style.opening=smoothRange(inView,.03,.9)
      style.drift=distance
      style.caption=smoothRange(inView,.5,.98)
      break
    case 'story':
      style.read=unit((height*.97-top)/Math.max(1,Math.min(.78*height,.92*size)))
      break
    case 'footer':
      style.arrival=smoothRange((height-top)/Math.max(1,Math.min(size,height)),0,.85)
      break
    default:style.depth=distance
  }
  return style
}

export const glideTime=(distance:number)=>Math.min(1.44,.55+.48*Math.sqrt(Math.abs(distance)/1000))
export const glideEase=(t:number)=>1-(1-unit(t))**3.5

// Conserve power on long pages. Only nearby scenes are measured, and all reads
// finish before any visual styles are written.
export function startScenes(root:HTMLElement){
  const selector='[data-scene],[data-reveal]'
  const active=new Set<HTMLElement>()
  const known=new Set<HTMLElement>()
  let frame=0
  const draw=()=>{
    frame=0
    const height=window.innerHeight
    const updates=Array.from(active,el=>{
      const rect=el.getBoundingClientRect()
      const style=sceneState(el.dataset.scene!,rect.top,rect.height,height)
      return {el,style}
    })
    for(const {el,style} of updates){
      for(const [name,value] of Object.entries(style)){
        const key='--'+name,str=value.toFixed(4)
        if(el.style.getPropertyValue(key)!==str)el.style.setProperty(key,str)
      }
    }
  }
  const queue=()=>{if(!frame&&active.size&&!document.hidden)frame=requestAnimationFrame(draw)}
  const vicinity=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const el=entry.target as HTMLElement
      if(entry.isIntersecting)active.add(el)
      else active.delete(el)
    }
    queue()
  },{rootMargin:'180px 0px'})
  const reveal=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue
      const el=entry.target as HTMLElement
      el.classList.remove('pending')
      el.classList.add('in')
      reveal.unobserve(el)
    }
  },{rootMargin:'0px 0px 4% 0px'})
  function register(el:HTMLElement){
    if(known.has(el))return
    known.add(el)
    if(el.dataset.scene){
      active.add(el)
      vicinity.observe(el)
    }
    if(el.hasAttribute('data-reveal')){
      if(el.getBoundingClientRect().top>window.innerHeight){
        el.classList.add('pending')
        reveal.observe(el)
      }else el.classList.add('in')
    }
  }
  function release(el:HTMLElement){
    active.delete(el)
    known.delete(el)
    vicinity.unobserve(el)
    reveal.unobserve(el)
    el.classList.remove('pending','in')
    if(el.dataset.scene){
      for(const name of Object.keys(sceneState(el.dataset.scene,0,1,1)))el.style.removeProperty('--'+name)
    }
  }
  // Updating Work results can replace cards without navigating to a new URL.
  const watch=new MutationObserver(records=>{
    let changed=false
    function visit(node:Node,handle:(el:HTMLElement)=>void){
      if(!(node instanceof HTMLElement))return
      if(node.matches(selector)){handle(node);changed=true}
      node.querySelectorAll<HTMLElement>(selector).forEach(el=>{handle(el);changed=true})
    }
    for(const r of records)r.removedNodes.forEach(node=>visit(node,release))
    for(const r of records)r.addedNodes.forEach(node=>visit(node,register))
    if(changed)queue()
  })
  root.querySelectorAll<HTMLElement>(selector).forEach(register)
  watch.observe(root,{subtree:true,childList:true})
  const size=new ResizeObserver(queue)
  size.observe(root)
  window.addEventListener('scroll',queue,{passive:true})
  window.addEventListener('resize',queue)
  document.addEventListener('visibilitychange',queue)
  draw()
  return ()=>{
    cancelAnimationFrame(frame)
    watch.disconnect();size.disconnect()
    window.removeEventListener('scroll',queue)
    window.removeEventListener('resize',queue)
    document.removeEventListener('visibilitychange',queue)
    known.forEach(release)
    vicinity.disconnect()
    reveal.disconnect()
  }
}
