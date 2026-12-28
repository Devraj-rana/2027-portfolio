import {useState} from 'react'
import {ArrowUpRight, Plus} from 'lucide-react'
import {ActionLink, Asterisk, Footer, Link} from './ui'
import {profile,pad} from './content'
import {Book} from './lab/Book'
import {Surface} from './lab/Surface'
import {Decode} from './Kinetics'
import './styles/about.css'

const skills=[
  {name:'Web applications',detail:'I build the interface and the logic behind it. In Hisaab, that means taking a group’s shared costs and showing each friend exactly what they owe.',tags:'React  /  TypeScript  /  Supabase',link:'/work/hisaab',action:'Explore Hisaab'},
  {name:'Websites',detail:'I start with the first decision a visitor has to make. For Chill Yard, people at the café need a menu, while people planning a visit need directions.',tags:'Responsive layouts  /  Interaction design',link:'/work/chill-yard',action:'Visit the case study'},
  {name:'3D & motion',detail:'I write shaders and build small interactive scenes. The reflective forms on my homepage respond to a drag, a mouse movement and the distance you scroll.',tags:'Three.js  /  WebGL  /  GLSL',link:'/lab',action:'Try the experiments'},
]

export function Toolbox(){
  const tools=profile.skills
  return <div className="toolbox" data-scene="tools" aria-label="Tools I use">
    <div>{[0,1,2].map(i=><div key={i} aria-hidden={i>0}>{tools.map(t=>
      <span key={t}>{t}<Asterisk/></span>)}</div>)}</div>
  </div>
}

export function About(){
  const [opened,open]=useState<number|null>(0)
  return <>
    <section className="about-hero inner-page wrap">
      <div className="about-lead">
        <div className="eyebrow"><span className="status-dot"/>{profile.role}</div>
        <h1 className="page-title"><Decode text={profile.name}/><span className="accent">.</span></h1>
        <p>{profile.bio}</p>
        <p>I’m pursuing a Master of Computer Applications at {profile.education.masters} after my BCA at {profile.education.bachelors}. Between projects, I experiment with light and motion in the browser.</p>
        <div className="about-links"><ActionLink href="/contact">Let’s talk</ActionLink>
          <a href={profile.socials[0][1]} target="_blank" rel="noopener noreferrer">GitHub <ArrowUpRight size={16}/></a></div>
      </div>
      <div className="field-notes"><Surface kind="silk" ambient/><Book/></div>
    </section>
    <Toolbox/>
    <section className="about-focus wrap" data-reveal="">
      <h2>What I do<span className="accent">.</span></h2>
      <div className="capabilities">{skills.map((s,i)=>
        <div className={'capability'+(opened===i?' expanded':'')} key={s.name}>
          <h3><button aria-expanded={opened===i} aria-controls={'skill-'+i} onClick={()=>open(opened===i?null:i)}>
            <span className="mono">{pad(i+1)}</span>{s.name}<Plus strokeWidth={1.5}/></button></h3>
          <div className="cap-detail" id={'skill-'+i} inert={opened!==i}>
            <div><p>{s.detail}</p><span className="mono">{s.tags}</span>
              <Link href={s.link}>{s.action} <ArrowUpRight size={16}/></Link>
            </div>
          </div>
        </div>)}</div>
    </section>
    <section className="about-answers wrap" aria-labelledby="answers-title">
      <div className="answers-lead">
        <div className="eyebrow"><span className="status-dot"/>About my work</div>
        <h2 id="answers-title">Quick answers<span className="accent">.</span></h2>
      </div>
      <div className="answers-list">
        <article id="projects">
          <h3>What apps have you built?</h3>
          <p>I built <Link href="/work/bhookha">Bhookha</Link> for local food delivery in Roorkee and <Link href="/work/pakhi-nest">Pakhi Nest Lunch</Link> for a hostel kitchen. Residents confirm lunch in one tap, so the cook knows how many meals to prepare.</p>
          <p>At <Link href="/work/chill-yard">Chill Yard</Link>, café guests scan a QR code to order from their table. I built <Link href="/work/social-insight">Social Insight</Link> so creators can track their Instagram audience growth.</p>
        </article>
        <article id="process">
          <h3>How does the 3D portfolio work?</h3>
          <p>I sample points from the letters in my name and the DR monogram. A WebGL shader moves the points between shapes. Your scroll position controls the transition, so you can reverse it halfway through.</p>
          <p>In the <Link href="/lab">Motion Lab</Link>, you can try smaller experiments such as <Link href="/lab/glass-shatter">glass shattering</Link> and <Link href="/lab/pond-ripple">pond ripples</Link>.</p>
        </article>
        <article id="enquiries">
          <h3>How can I reach you about a project?</h3>
          <p>Email <a href={'mailto:'+profile.email}>{profile.email}</a> or <Link href="/contact">send a project brief</Link>. Tell me who will use the site, what they need to do and when you’d like to launch.</p>
        </article>
      </div>
    </section>
    <Footer/>
  </>
}
