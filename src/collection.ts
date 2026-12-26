import {projects,type Project} from './content.ts'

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
