import {useEffect, useRef, useState} from 'react'
import {ArrowUpRight, Pause, Play, RotateCcw, SkipBack, SkipForward, Volume2, VolumeX, X} from 'lucide-react'
import {projects,profile,pad,shot,type Project} from './content'
import {asset} from './runtime'
import {Link,Mark,varStyle,useApp,useMountLayout} from './ui'
import {ProjectMedia} from './Work'
import {chapterCount,chapterSeconds,reelFrame,reelScore,reelSeconds,timeLabel} from './reelTimeline'
import {reelPlayer,type SoundState} from './reelPlayer'
import {lightRibbon} from './reelWave'
import './styles/reel.css'

const titles=['Opening',...projects.map(p=>p.name),'Contact']

function Credit({closing,close}:{closing:boolean;close:()=>void}){
  const title=closing?'Let’s talk':profile.name
  return <div className={'reel-credit'+(closing?' final-credit':'')}>
    <div className="reel-sign cue"><Mark/></div>
    <h2 aria-label={title}>{Array.from(title+'.').map((c,i)=>
      <span key={i} className={'cue'+(c==='.'?' accent':'')} style={varStyle({'--i':i})} aria-hidden="true">{c===' '?'\u00a0':c}</span>
    )}</h2>
    <div className="reel-credit-note cue">
      {closing?<><a href={'mailto:'+profile.email}>{profile.email}</a>
        <Link href="/contact" className="btn fill" onClick={close}>Get in touch <ArrowUpRight size={17}/></Link>
      </>:<div className="mono">{profile.role}<i/>Selected work</div>}
    </div>
  </div>
}

function ProjectShot({project,index,close}:{project:Project;index:number;close:()=>void}){
  const words=project.name.split(' ')
  const breakAt=words.length===1?1:words.length-1
  return <div className={'reel-project shot-'+project.slug} data-camera={index%3}>
    <div className="reel-number cue" aria-hidden="true">{pad(index)}</div>
    <div className="reel-studio cue">
      <ProjectMedia project={project} eager/>
    </div>
    <div className="reel-caption">
      <div className="mono reel-index cue">{pad(index)} <i/> {pad(projects.length)}</div>
      <h2 aria-label={project.name}>{[words.slice(0,breakAt),words.slice(breakAt)].filter(group=>group.length).map((group,i)=>
        <span key={i} aria-hidden="true"><em className="cue" style={varStyle({'--i':i})}>{group.join(' ')}</em></span>)}</h2>
      <div className="reel-detail cue">
        <p>{project.domain}</p>
        <Link href={'/work/'+project.slug} onClick={close} aria-label={'See '+project.name+' case study'}>View project <ArrowUpRight size={17}/></Link>
      </div>
    </div>
  </div>
}

export function Reel({close}:{close:()=>void}){
  const {reduced}=useApp()
  const dialog=useRef<HTMLDialogElement>(null)
  const canvas=useRef<HTMLCanvasElement>(null)
  const track=useRef<HTMLAudioElement>(null)
  const scrub=useRef<HTMLInputElement>(null)
  const clock=useRef<HTMLSpanElement>(null)
  const player=useRef<ReturnType<typeof reelPlayer>|null>(null)
  const [index,select]=useState(0)
  const [playing,play]=useState(true)
  const [end,finish]=useState(false)
  const [sound,setSound]=useState<SoundState>('on')
  const project=projects[index-1]
  const closing=index===chapterCount-1
  const soundLabel=sound==='unavailable'?'Audio unavailable':sound==='on'?'Mute reel':'Unmute reel'
  const label=end?'Replay reel':playing?'Pause reel':'Play reel'

  useMountLayout(()=>{
    const d=dialog.current!,slider=scrub.current!,counter=clock.current!
    d.showModal()
    const draw=lightRibbon(canvas.current!)
    let chapter=-1,second=-1,lastDraw=-1,ended=false
    const controller=reelPlayer(track.current!,{
      playback:play,sound:setSound,
      frame(seconds,resize){
        const frame=reelFrame(seconds)
        const changed=frame.index!==chapter
        if(changed){chapter=frame.index;select(chapter)}
        if(ended!==frame.ended){ended=frame.ended;finish(ended)}
        if(second!==Math.floor(frame.t)||changed){
          second=Math.floor(frame.t)
          counter.textContent=timeLabel(second)
          slider.setAttribute('aria-valuetext',titles[chapter]+', '+second+' seconds of '+reelSeconds)
        }
        const local=reduced?chapterSeconds/2:frame.local
        slider.value=String(frame.t)
        d.style.setProperty('--played',frame.t/reelSeconds*100+'%')
        d.style.setProperty('--at',-local+'s')
        if(changed||resize||(!reduced&&Math.abs(frame.t-lastDraw)>=1/32)){
          const item=projects[chapter-1]
          draw(reduced?chapter:frame.t,item?.tone??'#ff582b',!item,resize)
          lastDraw=frame.t
        }
      }
    })
    player.current=controller
    return ()=>{controller.stop();player.current=null;d.close()}
  },[reduced])

  // Warm only the following shot, not all the screenshots on page load.
  useEffect(()=>{
    const next=projects[index]
    if(!next)return
    for(const phone of [false,true]){
      if((phone&&next.format==='desktop')||(!phone&&next.format==='phone'))continue
      const image=new Image()
      image.src=shot(next,phone)
      image.decode().catch(()=>{})
    }
  },[index])

  const toggle=()=>player.current?.toggle()
  const mute=()=>player.current?.toggleSound()
  return <dialog ref={dialog} className="reel" aria-label="Project reel" onCancel={close} data-lenis-prevent=""
    style={varStyle({'--chapter':chapterSeconds+'s','--chapters':chapterCount})}
    onKeyDown={e=>{
      if(e.key.toLowerCase()==='m'&&!e.metaKey&&!e.ctrlKey&&!e.altKey){e.preventDefault();mute();return}
      if(e.target instanceof HTMLInputElement)return
      if(e.key===' '&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();toggle()}
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault()
        player.current?.nudge(e.key==='ArrowLeft'?-1:1)
      }
    }}>
    <audio ref={track} preload="auto" src={asset(reelScore)}/>
    <div className="reel-top">
      <div className="mono"><span className="reel-signal" aria-hidden="true" data-active={playing&&sound==='on'}>
        <i/><i/><i/><i/><i/></span>Project reel <span>/</span> 2027</div>
      <button aria-label="Close reel" className="round" onClick={close}><X size={20}/></button>
    </div>
    <div className={'reel-frame'+(project?'':' reel-bookend')} data-first={index===0} data-last={closing}
      style={varStyle({'--tint':project?.tone??'#ff6032','--shade':project?.ink??'#47150b','--wipe':projects[index]?.tone??'#ff6032'})}
      onClick={e=>{if(!(e.target instanceof Element&&e.target.closest('a')))toggle()}}>
      <div className="reel-bloom cue"/>
      <canvas ref={canvas} aria-hidden="true"/>
      <div className="reel-vignette"/>
      {project?<ProjectShot project={project} index={index} close={close}/>:<Credit closing={closing} close={close}/>}
      <div className="reel-wipe" aria-hidden="true"><i className="cue"/><i className="cue"/></div>
    </div>
    <div className="reel-controls">
      <div className="reel-transport">
        <button aria-label="Previous chapter" disabled={index===0} onClick={()=>player.current?.jump(-1)}><SkipBack size={16} fill="currentColor"/></button>
        <button className="round" aria-label={label} onClick={toggle}>{end?<RotateCcw size={19}/>:playing?<Pause fill="currentColor" size={16}/>:<Play fill="currentColor" size={16}/>}</button>
        <button aria-label="Next chapter" disabled={closing} onClick={()=>player.current?.jump(1)}><SkipForward size={16} fill="currentColor"/></button>
      </div>
      <div className="reel-time"><span ref={clock}>00:00</span><span> / {timeLabel(reelSeconds)}</span></div>
      <div className="reel-progress">
        <span/>
        <input ref={scrub} type="range" min={0} step={.05} max={reelSeconds} defaultValue={0}
          aria-label="Reel position in seconds" onChange={e=>player.current?.seek(Number(e.currentTarget.value))}/>
      </div>
      <button className="reel-audio round" aria-label={soundLabel} title={soundLabel} disabled={sound==='unavailable'} onClick={mute}>
        {sound==='on'?<Volume2 size={19}/>:<VolumeX size={19}/>}
      </button>
    </div>
  </dialog>
}
