import {chapterSeconds,reelFrame,reelSeconds} from './reelTimeline.ts'

export type SoundState='on'|'muted'|'blocked'|'unavailable'
type Events={
  frame:(seconds:number,resize?:boolean)=>void
  playback:(playing:boolean)=>void
  sound:(state:SoundState)=>void
}

// The media clock drives the entire reel. Keep a silent clock for browsers
// that reject audio playback or can't load the track.
export function reelPlayer(track:HTMLAudioElement,events:Events){
  let t=0,playing=false,disposed=false,hidden=document.hidden,request=0,attempt=0
  let sound:SoundState='on'
  let last=performance.now(),advanced=last
  const usesAudio=()=>sound==='on'||sound==='muted'
  const audible=()=>playing&&!hidden&&usesAudio()
  function silence(reason:'unavailable'|'blocked'){
    if(disposed)return
    attempt++
    track.pause()
    sound=reason
    events.sound(sound)
    last=performance.now()
  }
  function sync(){
    cancelAnimationFrame(request)
    const token=++attempt
    if(!audible())track.pause()
    if(!playing||hidden)return
    last=advanced=performance.now()
    if(audible()){
      if(Math.abs(track.currentTime-t)>.025)track.currentTime=t
      track.play().catch(err=>{
        if(!disposed&&token===attempt)silence(err.name==='NotAllowedError'?'blocked':'unavailable')
      })
    }
    request=requestAnimationFrame(tick)
  }
  function setPlaying(value:boolean){
    playing=value
    events.playback(value)
    sync()
  }
  function seek(seconds:number){
    t=reelFrame(seconds).t
    if(usesAudio())track.currentTime=t
    last=advanced=performance.now()
    events.frame(t)
    if(t===reelSeconds)setPlaying(false)
  }
  function tick(now:number){
    if(!playing||hidden||disposed)return
    if(usesAudio()){
      if(track.ended){seek(reelSeconds);return}
      const time=track.currentTime
      if(time!==t)advanced=now
      t=time
      if(now-advanced>2200)silence('unavailable')
    }else t+=Math.max(0,now-last)/1000
    last=now
    if(t>=reelSeconds){seek(reelSeconds);return}
    events.frame(t)
    request=requestAnimationFrame(tick)
  }
  function visibility(){
    hidden=document.hidden
    sync()
  }
  const resize=()=>events.frame(t,true)
  const failed=()=>silence('unavailable')
  track.addEventListener('error',failed)
  document.addEventListener('visibilitychange',visibility)
  window.addEventListener('resize',resize)
  events.frame(0)
  setPlaying(true)
  return {
    seek,
    jump(delta:number){
      const target=reelFrame(t).index+delta
      // When paused, land on a fully revealed frame, clear of the wipe.
      seek(Math.max(0,target)*chapterSeconds+(playing?0:chapterSeconds*.45))
    },
    nudge:(seconds:number)=>seek(t+seconds),
    toggle(){
      if(t>=reelSeconds)seek(0)
      setPlaying(!playing)
    },
    toggleSound(){
      if(sound==='unavailable')return
      const locked=sound==='blocked'
      sound=sound==='on'?'muted':'on'
      track.muted=sound==='muted'
      events.sound(sound)
      if(locked)sync()
    },
    stop(){
      disposed=true
      cancelAnimationFrame(request)
      track.pause()
      track.removeEventListener('error',failed)
      document.removeEventListener('visibilitychange',visibility)
      window.removeEventListener('resize',resize)
    }
  }
}
