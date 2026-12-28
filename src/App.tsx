import {useCallback, useEffect, useRef, useState} from 'react'
import {flushSync} from 'react-dom'
import Lenis from 'lenis'
import {startScenes,glideTime,glideEase} from './scrollMotion'
import {Home} from './Home'
import {SpatialHome} from './SpatialHome'
import type {SceneBookmark} from './scene/flight'
import {ViewSwitch,useSoundtrack} from './PortfolioControls'
import {Reel} from './Reel'
import {currentPath,destination} from './runtime'
import {Intro} from './Intro'
import {References} from './References'
import {Cursor} from './Cursor'
import {ScrollArt} from './ScrollArt'
import {Header} from './ui'
import {AppContext,useMountLayout} from './appContext'
import {getRoute,normalizedPath} from './routes'
import {Pages} from './Pages'
import {syncPageHead} from './metadata'
import {usePageTransition, useActionMotion} from './PageTransition'

const preference='dr-motion'

export function App({url}:{url:string}){
  const [path,setPath]=useState(normalizedPath(url))
  const [reduced,setReduced]=useState(false)
  const [standard,setStandard]=useState(false)
  const [reel,showReel]=useState(false)
  const home=path==='/'
  const immersive=home&&!standard
  const sound=useSoundtrack(home,reel)
  const classicY=useRef(0)
  const bookmark=useRef<SceneBookmark|null>(null)
  useMountLayout(()=>{
    try{setStandard(localStorage.getItem('dr-portfolio-view')==='classic')}catch{/* Default to 3D. */}
  },[])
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
      if(dest==='/')bookmark.current=null
      flushSync(()=>{showReel(false);setPath(dest)})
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

  function switchView(classic:boolean){
    if(home&&classic===standard)return
    try{localStorage.setItem('dr-portfolio-view',classic?'classic':'3d')}catch{/* Session only. */}
    if(!home){setStandard(classic);navigate('/');return}
    if(standard)classicY.current=window.scrollY
    const apply=()=>{
      flushSync(()=>setStandard(classic))
      if(classic){
        if(lenis.current){lenis.current.resize();lenis.current.scrollTo(classicY.current,{immediate:true,force:true})}
        else window.scrollTo(0,classicY.current)
      }
      document.querySelector<HTMLButtonElement>('.view-switch [aria-pressed=true]')?.focus({preventScroll:true})
    }
    if(reduced||!document.startViewTransition){apply();return}
    const root=document.documentElement
    root.classList.add('changing-view')
    const transition=document.startViewTransition(apply)
    transition.finished.finally(()=>root.classList.remove('changing-view'))
  }
  const selector=<ViewSwitch classic={standard} home={home} change={switchView}/>
  const openReel=()=>showReel(true)

  return <AppContext.Provider value={{path,reduced,motion,navigate,scrollTo}}>
    <References>
    <Cursor/>
    <Intro/>
    {overlay}
    {sound.media}
    {!immersive&&<Header selector={selector} music={sound.button}/>}
    {!immersive&&!path.startsWith('/lab')&&<ScrollArt gauge/>}
    <main id="main" tabIndex={-1} ref={main}>
      {immersive?<SpatialHome bookmark={bookmark} selector={selector} music={sound.button} reel={reel} openReel={openReel}/>:
        home?<Home reel={reel} openReel={openReel}/>:<Pages path={path}/>}
    </main>
    {home&&reel&&<Reel close={()=>showReel(false)}/>}
    </References>
  </AppContext.Provider>
}
