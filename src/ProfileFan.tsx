import {ArrowUpRight,Coffee} from 'lucide-react'
import {profile} from './content'
import {varStyle} from './ui'

const icons:Record<string,React.ReactNode>={
  GitHub:<path d="M12 1.6a10.5 10.5 0 0 0-3.3 20.5c.5.1.7-.2.7-.5v-2c-2.9.6-3.5-1.3-3.5-1.3-.5-1.1-1.2-1.4-1.2-1.4-1-.7.1-.7.1-.7 1 0 1.6 1.1 1.6 1.1 1 1.6 2.4 1.2 3 .9.1-.7.4-1.2.7-1.4-2.3-.3-4.8-1.2-4.8-5.2 0-1.2.4-2.1 1.1-2.9-.1-.2-.5-1.3.1-2.8 0 0 .9-.3 2.9 1.1a10.2 10.2 0 0 1 5.3 0c2-1.4 2.9-1.1 2.9-1.1.6 1.5.2 2.6.1 2.8.7.8 1.1 1.7 1.1 2.9 0 4-2.5 4.9-4.8 5.2.4.3.7.9.7 1.9v2.9c0 .3.2.6.7.5A10.5 10.5 0 0 0 12 1.6Z"/>,
  LinkedIn:<><rect x="3" y="8.6" width="4" height="12.3"/><circle cx="5" cy="4.8" r="2.2"/><path d="M10 8.6h3.8v1.7a4.1 4.1 0 0 1 3.8-2c4 0 4.4 2.7 4.4 5.9V21h-4v-6.6c0-1.6-.1-2.8-1.9-2.8-2.1 0-2.2 1.6-2.2 3.1V21H10z"/></>,
  Instagram:<><g fill="none" stroke="currentColor" strokeWidth="2.1"><rect x="2.8" y="2.8" width="18.4" height="18.4" rx="5.5"/><circle cx="12" cy="12" r="4.3"/></g><circle cx="17.55" cy="6.5" r="1.24"/></>,
  X:<path fillRule="evenodd" d="M2.5 3h5.9l4.7 6.3L18.6 3H21l-6.8 7.8L21.6 21h-5.9l-5.1-7-6.2 7H2l7.5-8.5zm3.1 1.6 10.9 14.8h1.94L7.55 4.6z"/>,
  Telegram:<path d="M2.3 11.1 20.7 4c1.1-.4 1.7.1 1.4 1.5l-3 14c-.2 1.1-1 1.3-1.9.8L11 15.8c-.7-.5-.6-.8 0-1.4l6.2-5.8c.6-.6.2-.7-.3-.4L8.8 13.5c-.6.4-1.2.5-2 .2l-4.4-1.3c-1-.4-1-.9-.1-1.3Z"/>,
}

export function ProfileFan(){
  return <div className="contact-profiles">
    <nav className="profile-fan" aria-label="Social links">
      {profile.socials.map(([label,url],i)=><a key={label} href={url} target="_blank" rel="noopener noreferrer" aria-label={label} style={varStyle({'--i':i})}>
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{icons[label]}</svg>
        <span aria-hidden="true">{label}</span>
      </a>)}
    </nav>
    <a className="coffee" href={profile.support} target="_blank" rel="noopener noreferrer">
      <Coffee size={16}/>Buy me a coffee <ArrowUpRight size={14}/>
    </a>
  </div>
}
