import {experiments,profile,projects} from './content.ts'

export const normalizedPath=(s:string)=>s.split(/[?#]/)[0].replace(/\/index\.html$/,'/').replace(/\/+$/,'')||'/'

// A short label belongs to the transition. Search results and shared pages get
// a longer title that explains what a visitor will find on that specific URL.
export const routes = [
  {path:'/',label:profile.name,title:profile.name+' — '+profile.role+' in '+profile.location,description:profile.headline},
  {path:'/work',label:'Work',title:'Web Development Projects — '+profile.name,
    description:'Explore '+profile.name+'’s web development portfolio, including Social Insight for Instagram analytics, Bachat Bites for food rescue and Hisaab for shared expenses.'},
  {path:'/about',label:'About',title:'About '+profile.name+' — '+profile.role,
    description:'Meet '+profile.name+', a developer from Roorkee based in Greater Noida, India. Learn how he works with React, TypeScript, Node.js, Three.js and WebGL.'},
  {path:'/lab',label:'Motion Lab',title:'Motion Lab — Interactive 3D and WebGL by '+profile.name,
    description:'Try ten interactive motion experiments by '+profile.name+', from glass shatter and silk to water ripples, liquid glass and a page-turning book.'},
  {path:'/contact',label:'Contact',title:'Contact '+profile.name+' — Web and 3D Projects',
    description:'Email '+profile.name+' at '+profile.email+' to discuss a website, full-stack web app or interactive 3D experience.'},
  ...projects.map(p=>({
    path:'/work/'+p.slug,label:p.name,title:p.name+' — '+p.domain+' | '+profile.name,
    description:p.description+' A project by '+profile.name+'.',
  })),
  ...experiments.map(e=>({
    path:'/lab/'+e.slug,label:e.name,title:e.name+' — Motion Lab | '+profile.name,
    description:e.name+' is an interactive browser experiment by '+profile.name+'. '+e.hint,
  })),
]
export type Route=typeof routes[number]
export const notFound:Route={path:'/404',label:'Page not found',title:'Page not found — '+profile.name,description:'Go back to the portfolio.'}
export const getRoute=(path:string)=>routes.find(r=>r.path===normalizedPath(path))||notFound
