import {useRef} from 'react'
import {ArrowUpRight} from 'lucide-react'
import {ActionLink,Footer,Link,useApp,varStyle} from './ui'
import {Selections} from './Work'
import {Surface} from './lab/Surface'
import {Toolbox} from './About'
import {asset} from './runtime'
import {profile,experiments,art} from './content'
import {Decode} from './Kinetics'
import './styles/home-sections.css'

const words='I’m Devraj Rana. I build both sides of a web app, from the menu on your phone to the order that reaches the kitchen.'.split(' ')
function Story(){
  const trail=useRef<HTMLDivElement>(null)
  const last=useRef([0,0,0])
  const {reduced}=useApp()
  return <section className="story wrap" data-scene="story" aria-label="About Devraj" onPointerMove={e=>{
      if(reduced||e.pointerType!=='mouse'&&!e.isPrimary)return
      const rect=e.currentTarget.getBoundingClientRect()
      const x=e.clientX-rect.x,y=e.clientY-rect.y
      const [px,py,i]=last.current
      if(Math.hypot(x-px,y-py)<Math.max(66,rect.width*.073))return
      const items=trail.current!.children
      const card=items[i%items.length] as HTMLImageElement
      if(!card.complete)return
      card.getAnimations().forEach(a=>a.cancel())
      card.style.zIndex=String(i)
      card.style.left=x+'px';card.style.top=y+'px'
      const rotate='rotate('+Math.sin(i*4.6)*17+'deg)'
      card.animate([
        {opacity:0,transform:'scale(.65) '+rotate},
        {opacity:.87,transform:'scale(1) '+rotate,offset:.19},
        {opacity:.75,transform:'scale(1) translateY(-6%) '+rotate,offset:.55},
        {opacity:0,transform:'scale(.85) translateY(47%) '+rotate}
      ],{duration:1120,easing:'ease-out'})
      last.current=[x,y,i+1]
    }}>
    <div className="trail" ref={trail} aria-hidden="true">
      {[...art,...art].map((item,i)=><img loading="lazy" src={asset('/lab/'+item+'-sm.webp')} alt="" key={i} width={188} height={234}/>)}
    </div>
    <div className="story-top"><div className="eyebrow"><span className="status-dot"/>About me</div><span className="mono">{profile.location}</span></div>
    <div className="story-thought">
      <p>{words.map((word,i)=><span className="story-word" key={i} style={varStyle({'--position':i/words.length})}>{word} </span>)}</p>
      <ActionLink href="/about" style="outline">More about me</ActionLink>
    </div>
  </section>
}

function Portal(){
  return <section className="portal-run" data-scene="portal" aria-labelledby="portal-title">
    <div className="lab-portal wrap">
    <div className="pond"><Surface kind="water" ambient/></div>
    <div className="portal-copy">
      <div className="eyebrow"><span className="status-dot"/>{experiments.length} interactive experiments</div>
      <h2 id="portal-title"><Decode text="Motion lab"/><span className="accent">.</span></h2>
      <Link href="/lab" className="btn fill">Enter the lab <ArrowUpRight size={17}/></Link>
    </div>
    </div>
  </section>
}
export function HomeSections(){
  return <><Selections/><Portal/><Story/><Toolbox/><Footer/></>
}
