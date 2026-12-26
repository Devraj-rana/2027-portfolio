import {useRef, useState, type FormEvent} from 'react'
import {ArrowLeft, ArrowUpRight, Check, Copy, Mail} from 'lucide-react'
import {profile} from './content'
import {makeDraft,type Draft} from './mail'
import {Asterisk, Email, Footer, Link, Magnetic, useApp} from './ui'
import {ProfileFan} from './ProfileFan'
import {OpenSaved,useReferences} from './References'
import './styles/contact.css'

const topics=['Website','Web app','3D & motion','Other']

export function Contact(){
  const {reduced}=useApp()
  const {items,attach,setAttach}=useReferences()
  const [topic,setTopic]=useState(topics[0])
  const [draft,setDraft]=useState<Draft>()
  const [copied,setCopied]=useState(false)
  const [manual,setManual]=useState(false)
  const preview=useRef<HTMLDialogElement>(null)
  const body=useRef<HTMLTextAreaElement>(null)

  function review(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    const data=new FormData(e.currentTarget)
    setCopied(false)
    setManual(false)
    setDraft(makeDraft(topic,data,attach?items:[]))
    preview.current?.showModal()
  }
  async function copy(){
    if(!draft)return
    try{
      await navigator.clipboard.writeText(draft.message)
      setCopied(true)
    }catch{
      body.current?.focus()
      body.current?.select()
      setManual(true)
    }
  }

  return <>
    <section className="inner-page contact-page wrap" aria-label="Contact"
      onPointerMove={e=>{
        if(reduced)return
        const r=e.currentTarget.getBoundingClientRect()
        e.currentTarget.style.setProperty('--beam-x',e.clientX-r.x+'px')
        e.currentTarget.style.setProperty('--beam-y',e.clientY-r.y+'px')
      }}>
      <div className="glow-beam" aria-hidden="true"/>
      <div className="contact-message">
        <div className="eyebrow"><span className="status-dot"/>{profile.availability}</div>
        <h1>Let’s <Asterisk/><br/>talk<span className="accent">.</span></h1>
        <p>I’m Devraj Rana, a full-stack developer in Greater Noida, India. Tell me what you’d like to build.</p>
        <Email/>
        <ProfileFan/>
      </div>
      <form className="brief-form" onSubmit={review}>
        <fieldset>
          <legend>What are you working on?</legend>
          <div className="topic-row">
            {topics.map(t=><label key={t} className={topic===t?'chosen':''}>
              <input type="radio" value={t} name="topic" checked={topic===t} onChange={()=>setTopic(t)}/>{t}
            </label>)}
          </div>
        </fieldset>
        <label>Your name<input name="name" type="text" autoComplete="name" placeholder="Name" maxLength={80} required pattern=".*\S.*"/></label>
        <label>Email address<input name="email" type="email" autoComplete="email" required placeholder="you@example.com" maxLength={180}/></label>
        <label>Project details<textarea name="message" rows={3} required maxLength={1400} placeholder="What would you like to build?" onChange={e=>e.target.setCustomValidity(e.target.value.trim()?'':'Please add a few details.')}/></label>
        {items.length>0&&<div className="reference-actions">
          <label><input type="checkbox" checked={attach} onChange={e=>setAttach(e.target.checked)}/> Include saved project links</label>
          <OpenSaved/>
        </div>}
        <div className="send-row">
          <Magnetic><button className="btn fill" type="submit">Review email <ArrowUpRight size={19}/></button></Magnetic>
          <p>Review your draft, then send it from your email app.</p>
        </div>
      </form>
    </section>
    <section className="brief-notes wrap" aria-labelledby="brief-guide">
      <h2 id="brief-guide" data-reveal="">Before you write<span className="accent">.</span></h2>
      <div className="brief-answers">
        <article data-reveal="">
          <h3>What can we build?</h3>
          <p>I build websites, full-stack apps and interactive 3D experiences. See <Link href="/work/social-insight">Social Insight</Link> for an analytics app or try the effects in my <Link href="/lab">Motion Lab</Link>.</p>
        </article>
        <article data-reveal="">
          <h3>What should I include?</h3>
          <p>Tell me who will use the site and what they need to do first. A launch date, a rough budget or a link to your current site helps me plan the next step.</p>
        </article>
        <article data-reveal="">
          <h3>Can I send examples?</h3>
          <p>Yes. Bookmark projects on the <Link href="/work">Work page</Link> and select “Include saved project links” in the form. You can review every link before sending your email.</p>
        </article>
      </div>
    </section>
    <dialog className="draft-modal" ref={preview} aria-label="Your email draft" data-lenis-prevent="">
      <button className="back" onClick={()=>preview.current?.close()}><ArrowLeft size={16}/> Edit details</button>
      <h2>Your email<span className="accent">.</span></h2>
      <div className="draft-info"><span>To</span>{profile.email}</div>
      <div className="draft-info"><span>Subject</span>{draft?.subject}</div>
      <textarea ref={body} aria-label="Email body" value={draft?.message||''} readOnly rows={8}/>
      <div className="send-row">
        <a className="btn fill" href={draft?.url}><Mail size={16}/> Open email app</a>
        <button className="btn" type="button" onClick={copy}>{copied?<Check size={16}/>:<Copy size={16}/>}{copied?'Copied':'Copy text'}</button>
      </div>
      <p aria-live="polite">{manual?'The message is selected. Use your device’s copy command.':'Nothing has been sent. If your email app doesn’t open, copy the text into a new message.'}</p>
    </dialog>
    <Footer compact/>
  </>
}
