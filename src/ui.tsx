import {createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type AnchorHTMLAttributes, type ReactNode, type MouseEvent} from 'react'
import { ArrowDown, ArrowUp, ArrowUpRight, Check, Copy, MoveRight, Moon, Pause, Play, Sun, X } from 'lucide-react'
import {profile} from './content'
import {destination} from './runtime'
import {ScrollArt} from './ScrollArt'

export const AppContext = createContext({
  path:'/', reduced:false, motion:()=>{}, navigate:(_path:string,_replace=false)=>{},
  scrollTo:(_el: string | number)=>{},
})
export const useApp = () => useContext(AppContext)
export const useMountLayout = typeof window==='undefined' ? useEffect : useLayoutEffect
export const varStyle = (obj: Record<string,string|number>) => obj as CSSProperties

export function Link({href='/',onClick,children,...props}:AnchorHTMLAttributes<HTMLAnchorElement>) {
  const {navigate,scrollTo}=useApp()
  function click(e: MouseEvent<HTMLAnchorElement>){
    onClick?.(e)
    if(e.defaultPrevented||e.button!==0||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||props.target||props.download)return
    if(href.startsWith('#')){
      e.preventDefault()
      scrollTo(href)
    } else if(href.startsWith('/')){
      e.preventDefault()
      navigate(href)
    }
  }
  return <a href={destination(href)} onClick={click} {...props}>{children}</a>
}

export function Mark(){
  return <svg viewBox="0 0 64 34" fill="currentColor" aria-hidden="true" className="monogram">
    <path d="M9 1h13c11 0 16 7 13 17C32 28 24 33 14 33H0L6 12h9l-4 13h5c5 0 9-3 10-8 2-5-1-8-6-8H7z"/>
    <path d="M32 1h20c9 0 13 5 11 12-1 5-5 9-11 10l6 10H47l-8-16h10c3 0 5-2 5-5 0-2-1-3-4-3H38c-1-3-3-6-6-8ZM29 33c4-2 8-8 9-13l6 13z"/>
  </svg>
}
export function Asterisk({className=''}:{className?:string}){
  return <svg className={'asterisk '+className} viewBox="0 0 48 48" aria-hidden="true">
    {Array.from({length:6},(_,i)=><path key={i} d="M24 0v48" transform={'rotate('+i*30+' 24 24)'} fill="none" stroke="currentColor" strokeWidth="5"/>)}
  </svg>
}

export function Magnetic({children,amount=.18,className=''}:{children:ReactNode;amount?:number;className?:string}){
  const {reduced}=useApp()
  return <span className={'magnetic '+className} onPointerMove={e=>{
    if(e.pointerType!=='mouse'||reduced)return
    const r=e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.translate = ((e.clientX-r.left-r.width/2)*amount)+'px '+((e.clientY-r.top-r.height/2)*amount)+'px'
  }} onPointerLeave={e=>{e.currentTarget.style.translate=''}}>{children}</span>
}
const menu=[['Home','/'],['Work','/work'],['About','/about'],['Lab','/lab']] as const
export function Theme(){
  const {reduced}=useApp()
  const [light,setLight]=useState(false)
  useMountLayout(()=>setLight(document.documentElement.dataset.theme==='light'),[])
  function change(e:MouseEvent<HTMLButtonElement>){
    const root=document.documentElement
    const next=light?'dark':'light'
    const apply=()=>{
      root.dataset.theme=next
      setLight(!light)
      document.querySelector('meta[name=theme-color]')?.setAttribute('content',light?'#090a0d':'#f5f3ee')
      try{localStorage.setItem('dr-theme',next)}catch{/* optional preference */}
    }
    if(reduced||!document.startViewTransition){apply();return}
    const rect=e.currentTarget.getBoundingClientRect()
    const x=rect.x+rect.width*.5,y=rect.y+rect.height*.5
    const r=Math.hypot(Math.max(x,window.innerWidth-x), Math.max(y,window.innerHeight-y))
    root.style.setProperty('--ink-origin',x+'px '+y+'px')
    root.style.setProperty('--ink-radius',Math.ceil(r)+'px')
    root.classList.add('ink-wipe')
    const transition=document.startViewTransition(apply)
    transition.finished.finally(()=>root.classList.remove('ink-wipe'))
  }
  return <button className="theme-toggle round" onClick={change} title={light?'Dark mode':'Light mode'}
    aria-label={light?'Switch to dark mode':'Switch to light mode'}>
    {light?<Moon size={17}/>:<Sun size={17}/>}
  </button>
}

export function Header(){
  const {path}=useApp()
  const [open,setOpen]=useState(false)
  const modal=useRef<HTMLDialogElement>(null)
  const header=useRef<HTMLElement>(null)
  useMountLayout(()=>{
    const check=()=>header.current?.classList.toggle('raised',window.scrollY>36)
    check()
    window.addEventListener('scroll',check,{passive:true})
    return ()=>window.removeEventListener('scroll',check)
  },[])
  useEffect(()=>{setOpen(false)},[path])
  useEffect(()=>{
    const box=modal.current
    if(open){box?.showModal()}else{box?.close()}
    const bp=window.matchMedia('(min-width: 761px)')
    const close=()=>{if(bp.matches)setOpen(false)}
    bp.addEventListener('change',close)
    return ()=>bp.removeEventListener('change',close)
  },[open])
  const active=(to:string)=>to==='/'?path==='/':path.startsWith(to)
  return <>
    <a href="#main" className="skip">Skip to content</a>
    <header className="header" ref={header}>
      <Link className="brand" href="/" aria-label={profile.name+' home'}><Mark/></Link>
      <nav className="nav" aria-label="Main">
        {menu.map(([label,to])=><Link key={label} href={to} aria-current={active(to)?'page':undefined} className="nav-item" aria-label={label}>
          <span className="nav-dot"/><span className="roll-clip"><span className="roll" data-label={label}>{label}</span></span>
        </Link>)}
      </nav>
      <div className="header-actions">
        <Theme/>
        <Magnetic><Link className="btn header-contact" href="/contact" aria-current={path==='/contact'?'page':undefined}>Let’s talk <ArrowUpRight size={17}/></Link></Magnetic>
        <button className="menu-toggle round" aria-label="Open menu" aria-expanded={open} aria-controls="mobile-menu" onClick={()=>setOpen(true)}><span/><span/></button>
      </div>
    </header>
    <dialog ref={modal} id="mobile-menu" className="mobile-menu" aria-label="Navigation" onClose={()=>setOpen(false)} data-lenis-prevent="">
      <div className="mobile-menu-top"><Mark/><button className="round" onClick={()=>setOpen(false)} aria-label="Close menu"><X size={22}/></button></div>
      <nav>{[...menu,['Contact','/contact']].map(([label,to],i)=><Link key={label} onClick={()=>setOpen(false)} href={to}
        className={active(to)?'current':''} style={varStyle({'--i':i})}>{label}<ArrowUpRight/></Link>)}</nav>
      <div className="mobile-bottom"><Email/><MotionButton/><Socials/></div>
    </dialog>
  </>
}
export function MotionButton(){
  const {reduced,motion}=useApp()
  return <button className="motion-button mono" onClick={motion} aria-label={reduced?'Enable motion':'Reduce motion'}>
    {reduced?<Play size={12}/>:<Pause size={12}/>} Motion {reduced?'off':'on'}</button>
}
export function Email(){
  const [copied,setCopied]=useState(false)
  const [manual,setManual]=useState(false)
  const timer=useRef(0)
  useEffect(()=>()=>window.clearTimeout(timer.current),[])
  const copy=async()=>{
    try {
      await navigator.clipboard.writeText(profile.email)
      setCopied(true)
      window.clearTimeout(timer.current)
      timer.current=window.setTimeout(()=>setCopied(false),2400)
    }catch{setManual(true)}
  }
  return <div className="email">
    <a href={'mailto:'+profile.email}>{profile.email}</a>
    <button className="circle-copy" aria-label="Copy email address" title="Copy email address" onClick={copy}>{copied?<Check size={16}/>:<Copy size={15}/>}</button>
    <span aria-live="polite" className="copy-status">{copied?'Copied':manual?'Select the address to copy it':''}</span>
  </div>
}

export function Socials(){
  return <nav className="socials" aria-label="Social links">
    {profile.socials.map(([name,url])=><a href={url} key={name} target="_blank" rel="noopener noreferrer">
      {name}<ArrowUpRight aria-hidden="true" size={14}/>
    </a>)}
  </nav>
}

export function Footer({compact=false}:{compact?:boolean}){
  const {scrollTo}=useApp()
  return <footer data-scene={compact?undefined:'footer'} className={'footer wrap'+(compact?' compact':'')}>
    {!compact&&<ScrollArt/>}
    {!compact&&<div className="footer-main">
      <div className="eyebrow"><span className="status-dot"/>Get in touch</div>
      <Link href="/contact" className="footer-talk">Let’s talk<span className="accent">.</span><ArrowUpRight aria-hidden="true" strokeWidth={1.45}/></Link>
      <div className="footer-links"><Email/><Socials/></div>
    </div>}
    <div className="footer-meta">
      <Link className="foot-home" href="/"><Mark/> <span>© 2027 {profile.name}</span></Link>
      <MotionButton/>
      <button onClick={()=>scrollTo(0)} className="to-top mono">Back to top <ArrowUp size={14}/></button>
    </div>
  </footer>
}

export function ActionLink({href,children,direction='out',style='fill'}:{href:string;children:ReactNode;direction?:'out'|'down'|'right';style?:'fill'|'outline'}){
  const Icon=direction==='down'?ArrowDown:direction==='right'?MoveRight:ArrowUpRight
  return <Magnetic><Link href={href} className={'btn '+style}>{children}<Icon size={18} strokeWidth={1.85}/></Link></Magnetic>
}
