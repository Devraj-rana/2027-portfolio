import {profile,type Project} from './content.ts'

export type Draft = {url:string;message:string;subject:string}

/** Build a draft only. No form data is sent to a service or saved to disk. */
export function makeDraft(topic:string,data:FormData,selected:Project[]):Draft{
  const field=(k:string)=>String(data.get(k)||'').trim()
  const name=field('name').replace(/[\r\n]+/g,' ')
  const subject=topic+' enquiry from '+name
  const examples=selected.length?['','Project references',...selected.map(p=>p.name+' — '+p.url)]:[]
  const message=['Hi '+profile.name.split(' ')[0]+',','',field('message'),...examples,'',name,field('email')].join('\r\n')
  return {subject,message,url:'mailto:'+profile.email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(message)}
}
