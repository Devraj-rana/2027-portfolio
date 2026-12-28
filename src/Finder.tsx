import {useEffect,useRef,useState,type KeyboardEvent} from 'react'
import {createPortal} from 'react-dom'
import {ArrowUpRight,ArrowUp,ArrowDown,CornerDownLeft,Search,FileText,Orbit,X} from 'lucide-react'
import {shot} from './content'
import {findPages} from './collection'
import {useApp,useMountLayout} from './appContext'
import './styles/finder.css'

function FinderDialog({dismiss}:{dismiss:()=>void}){
  const {navigate}=useApp()
  const popup=useRef<HTMLDialogElement>(null)
  const field=useRef<HTMLInputElement>(null)
  const list=useRef<HTMLDivElement>(null)
  const hover=useRef(false)
  const [query,search]=useState('')
  const [active,highlight]=useState(0)
  const results=findPages(query)
  const chosen=results[active]
  useMountLayout(()=>{
    const el=popup.current!
    el.showModal()
    field.current?.focus({preventScroll:true})
    const leave=()=>el.close()
    window.addEventListener('popstate',leave)
    return ()=>{window.removeEventListener('popstate',leave);el.close()}
  },[])
  useMountLayout(()=>{
    if(hover.current)return
    const box=list.current!
    if(active===0)box.scrollTop=0
    else box.children[active]?.scrollIntoView({block:'nearest'})
  },[active,query])
  function select(path:string){
    popup.current?.close()
    navigate(path)
  }
  function keys(e:KeyboardEvent<HTMLInputElement>){
    if(e.nativeEvent.isComposing||!chosen)return
    if(e.key==='Enter'){e.preventDefault();select(chosen.path)}
    if(e.key==='ArrowUp'||e.key==='ArrowDown'){
      e.preventDefault()
      hover.current=false
      highlight((active+(e.key==='ArrowUp'?-1:1)+results.length)%results.length)
    }
  }
  return <dialog className="finder" aria-label="Portfolio search" ref={popup} onClose={dismiss} data-lenis-prevent=""
    onClick={e=>{if(e.target===e.currentTarget)popup.current?.close()}}>
    <div>
      <div className="finder-field">
        <Search size={21} aria-hidden="true"/>
        <input ref={field} role="combobox" aria-label="Search the portfolio" autoComplete="off" spellCheck={false}
          aria-expanded={true} aria-controls="destinations" aria-autocomplete="list"
          aria-activedescendant={chosen?'choice-'+active:undefined}
          placeholder="Search the portfolio" value={query}
          onChange={e=>{hover.current=false;search(e.target.value);highlight(0)}} onKeyDown={keys}/>
        <button aria-label="Close search" onClick={()=>popup.current?.close()}><X size={17}/></button>
      </div>
      <div className="finder-list" ref={list} id="destinations" role="listbox" aria-label="Destinations">
        {results.map(({path,name,category,project},i)=>
          <div key={path} role="option" id={'choice-'+i} aria-selected={i===active}
            onPointerMove={e=>{if(e.pointerType==='mouse'&&i!==active){hover.current=true;highlight(i)}}}
            onMouseDown={e=>e.preventDefault()} onClick={()=>select(path)}>
            <span className="finder-preview" aria-hidden="true">
              {project?<img src={shot(project)} alt="" width="46" height="30"/>:category==='Lab'?<Orbit size={18}/>:<FileText size={18}/>}
            </span>
            <span>{name}</span><small className="mono">{category}</small><ArrowUpRight size={17}/>
          </div>)}
      </div>
      {!chosen&&<div className="finder-empty" role="status">
        <p>No matches. Try “café” or “glass”.</p>
        <button onClick={()=>{search('');highlight(0);field.current?.focus()}}>Show all</button>
      </div>}
      <div className="finder-hints mono" aria-hidden="true">
        <span><ArrowUp size={14}/><ArrowDown size={14}/> Move</span><span><CornerDownLeft size={14}/> Open</span>
        <span>Esc &nbsp; Close</span>
      </div>
    </div>
  </dialog>
}

export function Finder(){
  const [open,setOpen]=useState(false)
  useEffect(()=>{
    const keys=(e:globalThis.KeyboardEvent)=>{
      if(!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!=='k'||e.altKey||e.repeat||e.defaultPrevented)return
      if(document.querySelector('dialog:modal,.passage')){
        if(document.querySelector('.finder:modal'))e.preventDefault()
        return
      }
      e.preventDefault()
      setOpen(true)
    }
    window.addEventListener('keydown',keys)
    return ()=>window.removeEventListener('keydown',keys)
  },[])
  return <>
    <button className="finder-open" type="button" onClick={()=>setOpen(true)} aria-label="Search portfolio"
      title="Search portfolio (Ctrl or ⌘ + K)" aria-haspopup="dialog" aria-keyshortcuts="Control+k Meta+k">
      <Search size={17} aria-hidden="true"/><kbd>Ctrl K</kbd>
    </button>
    {open&&createPortal(<FinderDialog dismiss={()=>setOpen(false)}/>,document.body)}
  </>
}
