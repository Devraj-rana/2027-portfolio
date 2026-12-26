import {About} from './About'
import {Contact} from './Contact'
import {ActionLink,Footer} from './ui'
import {Sculpture} from './scene/Sculpture'
import {CaseStudy,Work} from './Work'
import {Lab} from './lab/Lab'
import {projects,experiments} from './content'
export function Pages({path}:{path:string}){
  if(path==='/about')return <About/>
  if(path==='/lab')return <Lab selected={0}/>
  const labIndex=experiments.findIndex(e=>path==='/lab/'+e.slug)
  if(labIndex!==-1)return <Lab selected={labIndex}/>
  if(path==='/contact')return <Contact/>
  if(path==='/work')return <Work/>
  const current=projects.find(p=>path==='/work/'+p.slug)
  if(current)return <CaseStudy project={current} key={current.slug}/>
  return <>
    <section className="missing hero wrap">
      <Sculpture simple initial={3}/>
      <div className="intro">
        <div className="eyebrow"><span className="status-dot"/>Page not found</div>
        <h1 className="page-title">404<span className="accent">.</span></h1>
        <p>The page you’re looking for doesn’t exist.</p>
        <ActionLink href="/">Back to home</ActionLink>
      </div>
    </section>
    <Footer compact/>
  </>
}
