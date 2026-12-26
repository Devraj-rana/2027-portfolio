import {createContext,useContext,useEffect,useRef,useState,type PointerEvent,type ReactNode} from 'react'
import {ArrowDown,ArrowUp,ArrowUpRight,Bookmark,GripVertical,Trash2,X} from 'lucide-react'
import {shot,type Project} from './content'
import {moveItem,resolveSaved} from './collection'
import {Counter} from './Kinetics'
import {Link,useApp,varStyle} from './ui'
import './styles/references.css'

type Notice={id:number;message:string;undo?:()=>void}
type Saved={
  items:Project[]
  toggle:(p:Project)=>void
  open:()=>void
  attach:boolean
  setAttach:(active:boolean)=>void
}
const store='dr-saved'
const Context=createContext<Saved>({items:[],toggle:()=>{},open:()=>{},attach:false,setAttach:()=>{}})
export const useReferences=()=>useContext(Context)

export function Tick(){
  return <svg className="tick" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" aria-hidden="true">
    <circle cx="12" cy="12" r="10" pathLength="1"/><path d="m7.7 12.5 2.9 2.8 5.9-6.5" pathLength="1"/>
  </svg>
}
function Toast({item,remove}:{item:Notice;remove:(id:number)=>void}){
  const [hold,setHold]=useState(false)
  useEffect(()=>{
    if(hold)return
    const expire=window.setTimeout(()=>remove(item.id),4900)
    return ()=>clearTimeout(expire)
  },[hold,item.id,remove])
  return <li className="toast" onFocus={()=>setHold(true)} onBlur={()=>setHold(false)}
    onPointerEnter={()=>setHold(true)} onPointerLeave={()=>setHold(false)}>
    <Tick/><span>{item.message}</span>
    {item.undo&&<button onClick={()=>{item.undo?.();remove(item.id)}}>Undo</button>}
    <button aria-label="Dismiss notification" onClick={()=>remove(item.id)}><X size={15}/></button>
  </li>
}

type Drag={from:number;to:number;y:number;start:number;step:number}

function Row({p,i,count,drag,onDrag,move,remove,close}:{
  p:Project;i:number;count:number;drag:Drag|null;onDrag:(d:Drag|null)=>void
  move:(i:number,to:number)=>void;remove:(p:Project)=>void;close:()=>void
}){
  const {reduced}=useApp()
  const row=useRef<HTMLLIElement>(null)
  const start=useRef<number|null>(null)
  const [swipe,setSwipe]=useState(0)
  const [removing,setRemoving]=useState(false)
  const timer=useRef(0)
  const held=drag?.from===i
  const slide=drag?held?drag.y:i<drag.from&&i>=drag.to?drag.step:i>drag.from&&i<=drag.to?-drag.step:0:0
  useEffect(()=>()=>clearTimeout(timer.current),[])
  function erase(){
    if(removing)return
    setRemoving(true)
    if(reduced)remove(p)
    else timer.current=window.setTimeout(()=>remove(p),310)
  }
  function startDrag(e:PointerEvent<HTMLButtonElement>){
    if(count<2||e.button!==0)return
    e.currentTarget.setPointerCapture(e.pointerId)
    onDrag({from:i,to:i,y:0,start:e.clientY,step:row.current!.offsetHeight})
  }
  function shift(e:PointerEvent<HTMLButtonElement>){
    if(!held||!drag)return
    const y=Math.max(-i*drag.step,Math.min((count-1-i)*drag.step,e.clientY-drag.start))
    onDrag({...drag,y,to:i+Math.round(y/drag.step)})
  }
  function stopDrag(){
    if(held&&drag){move(i,drag.to);onDrag(null)}
  }
  function finishSwipe(){
    if(start.current!==null&&swipe>94)erase()
    else setSwipe(0)
    start.current=null
  }
  return <li ref={row} className={'saved-row'+(held?' held':'')+(removing?' removing':'')+(drag?' sorting':'')}
    style={varStyle({'--shift':slide+'px','--swipe':swipe+'px'})}>
    <div className="saved-content">
      <div className="swipe-action" aria-hidden="true"><Trash2 size={18}/></div>
      <div className="row-face"
        onPointerDown={e=>{
          if(e.button!==0||e.pointerType==='mouse'||(e.target as Element).closest('button'))return
          start.current=e.clientX
        }}
        onPointerMove={e=>{
          if(start.current===null)return
          const dx=Math.max(0,start.current-e.clientX)
          if(dx>5&&!e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.setPointerCapture(e.pointerId)
          setSwipe(Math.min(153,dx))
        }}
        onPointerUp={finishSwipe} onPointerCancel={()=>{start.current=null;setSwipe(0)}}>
        <button className="drag-handle" disabled={count<2} title="Drag to reorder" aria-label={'Reorder '+p.name+' using drag or arrow keys'}
          onPointerDown={startDrag} onPointerMove={shift} onPointerUp={stopDrag}
          onPointerCancel={()=>onDrag(null)} onLostPointerCapture={stopDrag}
          onKeyDown={e=>{
            if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();move(i,i+(e.key==='ArrowUp'?-1:1))}
          }}><GripVertical size={19}/></button>
        <img src={shot(p)} alt="" width={54} height={45} draggable={false} loading="lazy"/>
        <Link href={'/work/'+p.slug} onClick={e=>{if(swipe>8)e.preventDefault();else close()}}>{p.name}</Link>
        <div className="saved-arrows">
          <button disabled={!i} aria-label={'Move '+p.name+' up'} onClick={()=>move(i,i-1)}><ArrowUp size={15}/></button>
          <button disabled={i===count-1} aria-label={'Move '+p.name+' down'} onClick={()=>move(i,i+1)}><ArrowDown size={15}/></button>
        </div>
        <button aria-label={'Remove '+p.name} onClick={erase}><X size={17}/></button>
      </div>
    </div>
  </li>
}

export function References({children}:{children:ReactNode}){
  const {path}=useApp()
  const dialog=useRef<HTMLDialogElement>(null)
  const values=useRef<Project[]>([])
  const next=useRef(0)
  const [items,setItems]=useState<Project[]>([])
  const [open,setOpen]=useState(false)
  const [attach,setAttach]=useState(false)
  const [drag,setDrag]=useState<Drag|null>(null)
  const [notes,setNotes]=useState<Notice[]>([])
  const dismiss=useRef((id:number)=>setNotes(v=>v.filter(t=>t.id!==id))).current
  useEffect(()=>{
    const load=()=>{
      try{
        values.current=resolveSaved(JSON.parse(localStorage.getItem(store)||'[]'))
        setItems(values.current)
      }catch{/* A blocked storage API still permits saving for this visit. */}
    }
    load()
    const sync=(e:StorageEvent)=>{if(e.key===store&&!dialog.current?.open)load()}
    window.addEventListener('storage',sync)
    return ()=>window.removeEventListener('storage',sync)
  },[])
  useEffect(()=>{
    if(open)dialog.current?.showModal()
    else {dialog.current?.close();setDrag(null)}
  },[open])
  useEffect(()=>{setOpen(false)},[path])

  function notice(message:string,undo?:()=>void){
    const note={id:++next.current,message,undo}
    setNotes(current=>[...current.slice(-2),note])
  }
  function update(list:Project[]){
    if(values.current===list)return
    values.current=list
    setItems(list)
    if(!list.length)setAttach(false)
    try{localStorage.setItem(store,JSON.stringify(list.map(p=>p.slug)))}
    catch{notice('Saved for this visit only.')}
  }
  function toggle(p:Project){
    const list=values.current
    const position=list.indexOf(p)
    if(position<0){
      update([...list,p])
      notice('Saved '+p.name,()=>update(values.current.filter(q=>q!==p)))
    }else{
      update(list.filter(q=>q!==p))
      notice('Removed '+p.name,()=>{
        const restored=values.current.slice()
        if(restored.includes(p))return
        restored.splice(position,0,p)
        update(restored)
      })
    }
  }
  function move(from:number,to:number){update(moveItem(values.current,from,to))}
  const notices=<ol className="toast-stack" aria-label="Notifications" aria-live="polite">
    {notes.map(note=><Toast item={note} key={note.id} remove={dismiss}/>)}
  </ol>
  return <Context.Provider value={{items,toggle,open:()=>setOpen(true),attach,setAttach}}>
    {children}
    {!open&&notices}
    <dialog ref={dialog} className="saved-drawer" aria-labelledby="drawer-title" data-lenis-prevent=""
      onClose={()=>setOpen(false)} onClick={e=>{if(e.target===dialog.current)setOpen(false)}}>
      <div className="saved-inner">
        <div className="saved-heading">
          <h2 id="drawer-title">Saved work<span className="accent">.</span></h2>
          <button className="round" aria-label="Close saved work" onClick={()=>setOpen(false)}><X size={18}/></button>
        </div>
        {items.length?<><p>Drag to reorder. Include your favourites as references in an enquiry.</p>
          <ol className="favorites" aria-label="Saved projects">
            {items.map((p,i)=><Row key={p.slug} {...{p,i,drag,move}} onDrag={setDrag} count={items.length} remove={toggle} close={()=>setOpen(false)}/>)}
          </ol>
          <Link href="/contact" className="btn fill" onClick={()=>{setAttach(true);setOpen(false)}}>Add to enquiry <ArrowUpRight size={16}/></Link>
        </>:<div className="no-saved">
          <Bookmark size={36} strokeWidth={1.35}/>
          <h3>No saved projects yet</h3>
          <p>Use the bookmark on a project to keep it here.</p>
          <Link href="/work" className="btn" onClick={()=>setOpen(false)}>Browse work <ArrowUpRight size={15}/></Link>
        </div>}
      </div>
      {open&&notices}
    </dialog>
  </Context.Provider>
}

export function Pin({project:p,caption=false}:{project:Project;caption?:boolean}){
  const {items,toggle}=useReferences()
  const saved=items.includes(p)
  return <button className={'pin'+(caption?' pin-caption':'')} aria-label={(saved?'Unsave ':'Save ')+p.name} aria-pressed={saved}
    title={saved?'Remove from saved work':'Save project'} onClick={()=>toggle(p)}>
    {saved?<Tick/>:<Bookmark size={17}/>}{caption&&(saved?'Saved':'Save')}
  </button>
}

export function OpenSaved(){
  const {open,items}=useReferences()
  return <button className="open-saved" onClick={open} aria-label={'Saved work, '+items.length+' projects'}>
    <Bookmark size={15} fill={items.length?'currentColor':'none'}/>Saved <Counter value={items.length}/>
  </button>
}
