export type MusicState='starting'|'on'|'blocked'|'off'|'error'
const key='dr-background-sound'

// The visitor's preference and the browser's actual playback state differ
// when a fresh tab requires a user gesture. Never display "on" until playing.
export function soundtrack(audio:HTMLAudioElement,notify:(state:MusicState)=>void){
  let enabled=true,paused=false,disposed=false,attempt=0
  let state:MusicState='starting'
  try{enabled=localStorage.getItem(key)!=='off'}catch{/* Private browsing. */}
  const report=(value:MusicState)=>{state=value;notify(value)}
  const sync=()=>{
    const token=++attempt
    if(disposed||!enabled||paused||document.hidden||document.documentElement.dataset.intro==='load'){
      audio.pause()
      if(!disposed)report(enabled?'starting':'off')
      return
    }
    if(!audio.paused&&state==='on')return
    report('starting')
    audio.volume=.18
    const failure=(err:Error)=>{
      if(disposed||token!==attempt)return
      report(err.name==='NotAllowedError'||err.name==='AbortError'?'blocked':'error')
    }
    try{
      audio.play().then(()=>{
        if(!disposed&&token===attempt&&!audio.paused)report('on')
      },failure)
    }catch(error){failure(error as Error)}
  }
  const resume=(e:Event)=>{
    if(state!=='blocked'||paused||!enabled||!e.isTrusted)return
    if(e.target instanceof Element&&e.target.closest('[data-music],[data-open-reel]'))return
    if(e instanceof KeyboardEvent&&(e.ctrlKey||e.metaKey||e.altKey||e.key==='Escape'))return
    sync()
  }
  const abort=new AbortController()
  const options={signal:abort.signal,capture:true,passive:true}
  for(const name of ['click','pointerup','touchend','keydown'])window.addEventListener(name,resume,options)
  document.addEventListener('visibilitychange',sync,options)
  const intro=new MutationObserver(()=>{
    if(document.documentElement.dataset.intro==='load')return
    intro.disconnect()
    sync()
  })
  if(document.documentElement.dataset.intro==='load'){
    intro.observe(document.documentElement,{attributes:true,attributeFilter:['data-intro']})
  }
  sync()
  return {
    toggle(){
      if(state==='error')audio.load()
      enabled=state==='error'||state==='blocked'||!enabled
      try{localStorage.setItem(key,enabled?'on':'off')}catch{/* Keep in memory. */}
      sync()
    },
    suspend(value:boolean){
      if(paused===value)return
      paused=value
      sync()
    },
    dispose(){
      disposed=true
      attempt++
      intro.disconnect()
      abort.abort()
      audio.pause()
    },
  }
}
