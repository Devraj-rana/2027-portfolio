import {experiments,profile,projects} from './content.ts'
export const normalizedPath=(s:string)=>s.split(/[?#]/)[0].replace(/\/index\.html$/,'/').replace(/\/+$/,'')||'/'
export const routes = [
  {path:'/',title:profile.name+' — '+profile.role,description:profile.headline},
  {path:'/work',title:'Work — '+profile.name,description:'A selection of real web apps and websites, from table ordering to shared expenses.'},
  {path:'/about',title:'About — '+profile.name,description:profile.bio},
  {path:'/lab',title:'Motion Lab — '+profile.name,description:'Ten experiments with light, glass, water, type and motion. Try them in your browser.'},
  {path:'/contact',title:'Contact — '+profile.name,description:'Talk to '+profile.name+' about a website, application or interactive 3D experience.'},
  ...projects.map(p=>({path:'/work/'+p.slug,title:p.name+' — '+profile.name,description:p.description})),
  ...experiments.map(e=>({path:'/lab/'+e.slug,title:e.name+' — Motion Lab — '+profile.name,description:e.hint})),
]
export const notFound={path:'/404',title:'Page not found — '+profile.name,description:'Go back to the portfolio.'}
export const getRoute=(path:string)=>routes.find(r=>r.path===normalizedPath(path))||notFound
