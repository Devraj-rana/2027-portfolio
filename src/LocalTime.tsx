import {useEffect,useState} from 'react'
import {profile} from './content'

// Keep the server markup stable and update only when the displayed minute changes.
const local=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
export function LocalTime(){
  const [clock,setClock]=useState('')
  useEffect(()=>{
    let timer=0
    function tick(){
      clearTimeout(timer)
      if(document.hidden)return
      const now=Date.now()
      setClock(local.format(now))
      timer=window.setTimeout(tick,60000-now%60000+50)
    }
    tick()
    document.addEventListener('visibilitychange',tick)
    return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',tick)}
  },[])
  const [hours,minutes]=clock?clock.split(':').map(Number):[0,0]
  return <span className="local-time">
    <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10"/>
      <path d="M12 12V7.5" transform={'rotate('+(hours*30+minutes*.5)+' 12 12)'}/>
      <path d="M12 12V4.5" transform={'rotate('+(minutes*6)+' 12 12)'}/>
    </svg>
    <span>{profile.location}</span>
    <span className="zone mono">{clock&&<time dateTime={clock}>{clock} IST</time>}</span>
  </span>
}
