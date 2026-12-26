import {useEffect, useRef, useState, type PointerEvent} from 'react'
import {ArrowLeft, ArrowRight} from 'lucide-react'
import {pad} from '../content'
import {asset} from '../runtime'
import {Counter} from '../Kinetics'
import {useApp,varStyle} from '../ui'
import '../styles/book.css'

const spreads=[
  {title:'Light',topic:'Reflections',image:'passage',color:'#dae3ee',text:'A thin edge can give a flat shape depth. I start with the reflection, then turn the object until the light describes its shape.'},
  {title:'Pace',topic:'Movement',image:'relay',color:'#e1eaa4',text:'A menu should open in a heartbeat. A landscape can take its time. The same animation feels different at the speed of a hand.'},
  {title:'Form',topic:'Materials',image:'signal',color:'#ff7853',text:'A brushed dial catches light in fine rings. A glass button bends the image beneath it. Small details tell your fingers what to expect.'},
  {title:'Space',topic:'Composition',image:'still',color:'#f2e8d9',text:'A quiet stretch between two projects gives the eye somewhere to rest. I leave room for a pause before the next interaction.'},
]
const last=spreads.length-1
type Flip={from:number;dir:number;progress:number}
const limit=(n:number)=>Math.min(1,Math.max(0,n))

function Sheet({page,side}:{page:number;side:'left'|'right'}){
  const spread=spreads[page]
  return <div className={'book-sheet sheet-'+side} style={{backgroundColor:spread.color}}>
    {side==='left'?<>
      <img src={asset('/lab/'+spread.image+'.webp')} draggable={false} loading="lazy" alt=""/>
      <span>DR &nbsp;/&nbsp; {pad(page*2+1)}</span>
    </>:<>
      <div className="book-top"><i/>Field notes<span>{pad(page*2+2)}</span></div>
      <h3>{spread.title}</h3>
      <p>{spread.text}</p>
      <div className="book-tail">{spread.topic}<span>✳</span></div>
    </>}
  </div>
}

export function Book(){
  const {reduced}=useApp()
  const [page,setPage]=useState(0)
  const [flip,setFlip]=useState<Flip|null>(null)
  const frame=useRef(0)
  const drag=useRef<{x:number;w:number;dir:number;progress:number}|null>(null)
  useEffect(()=>()=>cancelAnimationFrame(frame.current),[])
  function turn(dir:number,progress=0,commit=true){
    if(frame.current||page+dir<0||page+dir>last)return
    const end=commit?1:0
    if(reduced){if(commit)setPage(page+dir);setFlip(null);return}
    const start=performance.now(),duration=270+Math.abs(progress-end)*520
    function tick(ts:number){
      const t=limit((ts-start)/duration)
      const ease=progress===0 ? (1-Math.cos(Math.PI*t))*.5 : 1-(1-t)**3
      if(t>=1){
        if(commit)setPage(page+dir)
        frame.current=0
        setFlip(null)
        return
      }
      setFlip({from:page,dir,progress:progress+(end-progress)*ease})
      frame.current=requestAnimationFrame(tick)
    }
    frame.current=requestAnimationFrame(tick)
  }
  function onDown(e:PointerEvent<HTMLDivElement>){
    if(e.button!==0||flip||frame.current)return
    const r=e.currentTarget.getBoundingClientRect()
    const dir=e.clientX-r.x>r.width/2?1:-1
    if(page+dir<0||page+dir>last)return
    drag.current={x:e.clientX,w:r.width,dir,progress:0}
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function onMove(e:PointerEvent<HTMLDivElement>){
    const d=drag.current
    if(!d||reduced)return
    d.progress=limit((d.x-e.clientX)*d.dir/d.w*1.25)
    if(d.progress>.008 || flip)setFlip({from:page,dir:d.dir,progress:d.progress})
  }
  function release(e:PointerEvent<HTMLDivElement>,cancelled=false){
    const d=drag.current
    drag.current=null
    if(d)turn(d.dir,d.progress,!cancelled&&(reduced||Math.abs(e.clientX-d.x)<7||d.progress>.21))
  }
  const left=flip?Math.min(page,page+flip.dir):page
  const right=flip?Math.max(page,page+flip.dir):page
  const angle=flip?(flip.dir===1?flip.progress:1-flip.progress)*-180:0
  return <div className="book-stage" role="group" aria-label="Field notes, interactive book"
    onKeyDown={e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();turn(e.key==='ArrowLeft'?-1:1)}
    }}>
    <div className="book-scene">
      <div className="book-body" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={e=>release(e)}
        onPointerCancel={e=>release(e,true)} aria-hidden="true">
        <div className="book-base base-left"><Sheet page={left} side="left"/></div>
        <div className="book-base base-right"><Sheet page={right} side="right"/></div>
        {flip&&<div className="turn-sheet" style={varStyle({'--angle':angle+'deg','--dimpage':Math.sin(Math.abs(angle)*Math.PI/180)*.48})}>
          <div className="turn-front"><Sheet page={left} side="right"/></div>
          <div className="turn-back"><Sheet page={right} side="left"/></div>
        </div>}
      </div>
    </div>
    <div className="sr-only" aria-live="polite">Page {page+1}. {spreads[page].title}. {spreads[page].text}</div>
    <div className="book-controls">
      <button className="round" aria-label="Previous page" onClick={()=>turn(-1)} disabled={page===0}><ArrowLeft size={17}/></button>
      <span className="mono"><Counter value={page+1}/> / {pad(spreads.length)}</span>
      <button className="round" aria-label="Next page" onClick={()=>turn(1)} disabled={page===last}><ArrowRight size={17}/></button>
    </div>
  </div>
}
