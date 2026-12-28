import {projects,experiments,profile,type Project} from './content.ts'

function simple(value:string){
  return value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim()
}

export function searchProjects(query:string,filter='All'){
  const terms=simple(query).split(/\s+/)
  return projects.filter(project=>{
    if(filter!=='All'&&project.type!==filter)return false
    const haystack=simple([project.name,project.type,project.domain,project.description,project.slug,project.url].join(' '))
    return terms.every(t=>haystack.includes(t))
  })
}

type Destination={path:string;name:string;category:'Page'|'Project'|'Lab';project?:Project;keywords:string}
const destinations:Destination[]=[
  {path:'/',name:'Home',category:'Page',keywords:profile.name+' 3D classic'},
  {path:'/work',name:'Work',category:'Page',keywords:'projects case studies'},
  {path:'/about',name:'About',category:'Page',keywords:profile.name+' skills profile education'},
  {path:'/lab',name:'Motion Lab',category:'Page',keywords:'experiments animation'},
  {path:'/contact',name:'Contact',category:'Page',keywords:'hire email brief '+profile.email},
  ...projects.map(project=>({path:'/work/'+project.slug,name:project.name,category:'Project' as const,project,
    keywords:[project.domain,project.type,project.description].join(' ')})),
  ...experiments.map(item=>({path:'/lab/'+item.slug,name:item.name,category:'Lab' as const,keywords:item.hint})),
]

export function findPages(query:string){
  const q=simple(query)
  if(!q)return destinations
  const terms=q.split(/\s+/)
  return destinations.filter(row=>{
    const haystack=simple([row.name,row.path,row.category,row.keywords].join(' '))
    return terms.every(term=>haystack.includes(term))
  }).sort((a,b)=>Number(simple(b.name).startsWith(q))-Number(simple(a.name).startsWith(q)))
}

/** Storage contains public project slugs only. Discard stale, duplicate or malformed values. */
export function resolveSaved(value:unknown):Project[]{
  if(!Array.isArray(value))return []
  return [...new Set(value)].flatMap(slug=>projects.filter(p=>p.slug===slug))
}

export function moveItem<T>(list:T[],index:number,next:number){
  if(index===next||Math.min(index,next)<0||Math.max(index,next)>=list.length)return list
  const copy=list.slice()
  const [item]=copy.splice(index,1)
  copy.splice(next,0,item)
  return copy
}
