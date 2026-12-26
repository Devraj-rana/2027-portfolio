import {projects} from './content.ts'

export const reelScore='/audio/dr-reel.mp3'
export const chapterSeconds=4
export const chapterCount=projects.length+2
export const reelSeconds=chapterCount*chapterSeconds

export function reelFrame(seconds:number){
  const t=Math.max(0,Math.min(reelSeconds,seconds))
  const index=Math.min(chapterCount-1,Math.floor(t/chapterSeconds))
  return {t,index,local:t-index*chapterSeconds,ended:t===reelSeconds}
}

export function timeLabel(seconds:number){
  const two=(n:number)=>String(Math.floor(n)).padStart(2,'0')
  return two(seconds/60)+':'+two(seconds%60)
}
