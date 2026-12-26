// Each row keeps its original width as area moves from one glyph to the next.
export type LetterFrame={weight:number,offset:number,stretch:number,lift:number,tilt:number}
const clamp=(x:number,lo=0,hi=1)=>Math.max(lo,Math.min(x,hi))
const bell=(x:number)=>Math.exp(-x*x)

export function nameLine(widths:number[],row:number,pointerX:number,focus:number,burst:number,idle:number,scroll:number){
  const result:LetterFrame[]=[]
  let total=0,expanded=0
  const sum=widths.reduce((a,b)=>a+b,0)
  if(sum<=0)return result
  const n=widths.length
  for(let i=0;i<n;i++){
    const x=(total+widths[i]*.5)/sum
    const near=bell((x-pointerX)*4.45)
    const sweep=burst*2.45-.46-x-row*.26
    const strike=burst>=1?0:bell(sweep*4.8)-.39*bell((sweep-.285)*6.6)
    const idlePhase=idle*2.56-.56-x-row*.16
    const breath=idle>=1?0:bell(idlePhase*3.8)-.52*bell((idlePhase-.31)*4)
    const push=focus*(near*1.62-.60)
    const wave=push+strike+breath*.42*(1-focus)
    const peel=clamp((scroll-.07-x*.16-row*.055)*2.1)
    const factor=clamp(1+wave*.52,.60,1.63)
    result.push({
      weight:Math.round(clamp(500+wave*418-300*peel,120,900)),
      offset:0,stretch:factor,
      lift:-.048*focus*near-.155*strike-.032*breath*(1-focus)-peel*peel*.47,
      tilt:focus*near*(x-pointerX)*-12+strike*(x-.45)*10-peel*(x-.52)*26,
    })
    total+=widths[i]
    expanded+=widths[i]*factor
  }
  let dx=0
  for(let i=0;i<n;i++){
    const item=result[i]
    item.stretch*=total/expanded
    item.offset=dx
    dx+=widths[i]*(item.stretch-1)
  }
  return result
}
