import {useCallback, useEffect, useRef, useState} from 'react'
import {flushSync} from 'react-dom'
import Lenis from 'lenis'
import {startScenes,glideTime,glideEase} from './scrollMotion'
import {Home} from './Home'
import {SpatialHome} from './SpatialHome'
import {Orbit} from 'lucide-react'
import {currentPath,destination} from './runtime'
import {Intro} from './Intro'
import {References} from './References'
import {Cursor} from './Cursor'
import {ScrollArt} from './ScrollArt'
import {AppContext, Header, useMountLayout} from './ui'
import {getRoute,normalizedPath} from './routes'
import {Pages} from './Pages'
import {syncPageHead} from './metadata'
import {usePageTransition, useActionMotion} from './PageTransition'

const preference='dr-motion'

export function App({url}:{url:string}){
  const [path,setPath]=useState(normalizedPath(url))
  const [reduced,setReduced]=useState(false)
  const [standard,setStandard]=useState(false)
  const immersive=path==='/'&&!standard
  function view(regular:boolean){
    travel('/',false,()=>{
      flushSync(()=>setStandard(regular))
      if(lenis.current)lenis.current.scrollTo(0,{immediate:true,force:true})
      else window.scrollTo(0,0)
    })
  }
  const lenis=useRef<Lenis | null>(null)
  const main=useRef<HTMLElement>(null)
  const {travel,overlay,cancel}=usePageTransition(reduced)
  useActionMotion(reduced)

  useMountLayout(()=>{
    const system=matchMedia('(prefers-reduced-motion: reduce)')
    const update=()=>{
      let setting
      try {setting=localStorage.getItem(preference)}catch{/* privacy mode */}
      setReduced(setting?setting==='reduced':system.matches)
    }
    update()
    system.addEventListener('change',update)
    return ()=>system.removeEventListener('change',update)
  },[])
  const motion=()=>{
    try{localStorage.setItem(preference,reduced?'full':'reduced')}catch{/* in-memory preference */}
    setReduced(!reduced)
  }
  useMountLayout(()=>{
    document.documentElement.dataset.motion = reduced?'reduced':'full'
    if(reduced||immersive)return
    const scroller=new Lenis({
      autoRaf:true,lerp:.088,smoothWheel:true,wheelMultiplier:.96,
      smoothKeyboard:true,syncTouch:false,allowNestedScroll:false,
      prevent:node=>node.matches('dialog:modal,[data-lenis-prevent],textarea,select'),
    })
    lenis.current=scroller
    return ()=>{scroller.destroy();lenis.current=null}
  },[reduced,immersive])

  const scrollTo=useCallback((target:number|string)=>{
    const el=typeof target==='string'?document.querySelector<HTMLElement>(target):target
    if(el===null)return
    const margin=target==='#selected'?(window.innerWidth<=760?23:0):68
    const y=typeof el==='number'?el:el.getBoundingClientRect().top+window.scrollY-margin
    if(lenis.current)lenis.current.scrollTo(y,{duration:glideTime(y-window.scrollY),easing:glideEase})
    else window.scrollTo(0,y)
  },[])

  useEffect(()=>{
    syncPageHead(getRoute(path))
    if(immersive||reduced||!window.IntersectionObserver||!main.current)return
    return startScenes(main.current)
  },[path,reduced,immersive])

  const navigate=useCallback((next:string,replace=false,restore?:number)=>{
    const dest=normalizedPath(next)
    if(path===dest && restore===undefined){cancel();scrollTo(0);return}
    const inLab=(route:string)=>getRoute(route).path.startsWith('/lab')
    const lab=inLab(dest)&&inLab(path)
    const switchPage=()=>{
      if(restore===undefined){
        history.replaceState({y:window.scrollY},'',location.href)
        if(replace)history.replaceState({y:0},'',destination(next))
        else history.pushState({y:0},'',destination(next))
      }
      flushSync(()=>setPath(dest))
      if(!lab){
        main.current?.focus({preventScroll:true})
        lenis.current?.resize()
        if(lenis.current) lenis.current.scrollTo(restore||0,{immediate:true,force:true})
        else window.scrollTo(0,restore||0)
      }
    }
    // Keep the interactive viewer and its focus alive during Lab's in-place wipe.
    if(lab){cancel();switchPage()}
    else travel(dest,restore!==undefined,switchPage)
  },[path,cancel,travel,scrollTo])

  useEffect(()=>{
    history.scrollRestoration='manual'
    const pop=(e:PopStateEvent)=>navigate(currentPath(),false,e.state?.y??0)
    window.addEventListener('popstate',pop)
    return ()=>window.removeEventListener('popstate',pop)
  },[navigate])

  return <AppContext.Provider value={{path,reduced,motion,navigate,scrollTo}}>
    <References>
    <Cursor/>
    <Intro/>
    {overlay}
    {!immersive&&<Header/>}
    {!immersive&&!path.startsWith('/lab')&&<ScrollArt gauge/>}
    <main id="main" tabIndex={-1} ref={main}>
      {immersive?<SpatialHome pageView={()=>view(true)}/>:path==='/'?<><Home/>
        <button className="btn page-experience" onClick={()=>view(false)}><Orbit size={17}/>3D view</button>
      </>:<Pages path={path}/>}
    </main>
    </References>
  </AppContext.Provider>
}
