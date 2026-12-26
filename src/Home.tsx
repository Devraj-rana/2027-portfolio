import {useState} from 'react'
import {ArrowDown,Play} from 'lucide-react'
import {Sculpture} from './scene/Sculpture'
import {profile} from './content'
import {ActionLink,Link,useApp} from './ui'
import {Reel} from './Reel'
import {Signature} from './Signature'
import {HomeSections} from './HomeSections'

export function Home(){
  const [reel,setReel]=useState(false)
  const {scrollTo}=useApp()
  const [shape,setShape]=useState(0)
  const [pulse,sendPulse]=useState(0)
  return <>
    <div className="hero-stage" data-scene="hero">
    <section className="hero wrap" aria-label="Introduction" data-form={shape}
      onFocusCapture={e=>{
        if(window.scrollY>innerHeight*.24&&e.target.matches(':focus-visible'))scrollTo(0)
      }}>
      <div className="atmosphere" aria-hidden="true"/>
      <Sculpture onChange={setShape} pulse={pulse} paused={reel}/>
      <div className="intro">
        <div className="eyebrow status hero-in"><span className="status-dot"/>{profile.availability}</div>
        <Signature shape={shape} pulse={()=>sendPulse(n=>n+1)}/>
        <p className="hero-sub hero-in"><strong>{profile.role}</strong> building interactive<br className="wide-break"/> websites and 3D experiences.</p>
        <div className="intro-actions hero-in">
          <ActionLink href="#selected" direction="down">View work</ActionLink>
          <button className="watch" onClick={()=>setReel(true)}><span className="play-icon"><Play size={14} strokeWidth={1.6} fill="currentColor"/></span>Play reel</button>
        </div>
      </div>
      <Link href="#selected" className="scroll-hint mono"><span><ArrowDown size={16}/></span>Scroll to explore</Link>
    </section>
    </div>
    <HomeSections/>
    {reel&&<Reel close={()=>setReel(false)}/>}
  </>
}
