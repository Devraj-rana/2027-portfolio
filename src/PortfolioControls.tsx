import {useRef,useState} from 'react'
import {LayoutList,Orbit,Volume2,VolumeX,RotateCw} from 'lucide-react'
import {asset} from './runtime'
import {reelScore} from './reelTimeline'
import {useMountLayout} from './appContext'
import {soundtrack,type MusicState} from './soundtrack'
import './styles/controls.css'

export function ViewSwitch({classic,home,change}:{classic:boolean;home:boolean;change:(classic:boolean)=>void}){
  return <div role="group" aria-label="Portfolio view" className="view-switch" data-nosnippet="" data-control=""
    data-style={home?(classic?'classic':'space'):'other'}>
    <button type="button" onClick={()=>change(false)} aria-pressed={home&&!classic} aria-label="3D portfolio" title="Interactive 3D portfolio">
      <Orbit aria-hidden="true" size={15}/><span>3D</span>
    </button>
    <button type="button" onClick={()=>change(true)} aria-pressed={home&&classic} aria-label="Classic portfolio" title="Classic scrolling portfolio">
      <LayoutList aria-hidden="true" size={15}/><span>Classic</span>
    </button>
  </div>
}

const controls:Record<MusicState,[string,string]>={
  on:['Sound on','Mute background music'],
  off:['Sound off','Play background music'],
  blocked:['Enable sound','Enable background music'],
  starting:['Sound','Mute background music'],
  error:['Retry sound','Retry background music'],
}

export function useSoundtrack(home:boolean,paused:boolean){
  const audio=useRef<HTMLAudioElement>(null)
  const player=useRef<ReturnType<typeof soundtrack>|null>(null)
  const [state,report]=useState<MusicState>('starting')
  useMountLayout(()=>{
    if(!home)return
    const controller=soundtrack(audio.current!,report)
    player.current=controller
    return ()=>{controller.dispose();player.current=null}
  },[home])
  useMountLayout(()=>{player.current?.suspend(paused)},[paused,home])
  const [label,action]=controls[state]
  return {
    media:home&&<audio loop preload="none" ref={audio} src={asset(reelScore)}/>,
    button:home&&<button type="button" className="music-control" data-music={state} data-nosnippet=""
      aria-label={action} title={action} aria-pressed={state==='on'} onClick={()=>player.current?.toggle()}>
      <span className="music-symbol" aria-hidden="true">
        {state==='on'?<span className="music-level"><i/><i/><i/><i/><i/></span>:
          state==='error'?<RotateCw size={15}/>:state==='off'?<VolumeX size={17}/>:<Volume2 size={17}/>}
      </span>
      <span className="music-label">{label}</span>
    </button>,
  }
}
