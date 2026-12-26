import {useEffect,useRef} from 'react'
import {MoveHorizontal} from 'lucide-react'
import {useApp,varStyle} from './ui'
import './styles/cursor.css'

/** No cursor substitution until a real mouse event. Touch, forms and dialogs stay native. */
export function Cursor(){
  const {reduced,path}=useApp()
  const ref=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const fine=matchMedia('(hover:hover) and (pointer:fine)')
    if(reduced)return
    const root=document.documentElement
    const cursor=ref.current!, core=cursor.firstElementChild as HTMLElement
    const orbit=cursor.lastElementChild as HTMLElement
    let visible=false,x=0,y=0,ox=0,oy=0,frame=0,prev=0,mode=''
    const render=(now:number)=>{
      const ease=1-Math.exp(-.019*(prev?Math.min(60,now-prev):16))
      prev=now
      frame=0
      ox+=(x-ox)*ease;oy+=(y-oy)*ease
      orbit.style.transform='translate3d('+ox+'px,'+oy+'px,0)'
      if(visible&&Math.hypot(x-ox,y-oy)>.1)frame=requestAnimationFrame(render)
      else prev=0
    }
    const hide=()=>{
      if(!visible)return
      visible=false
      root.classList.remove('pointer-on')
      cursor.classList.remove('pressed')
    }
    const move=(event:PointerEvent)=>{
      const target=event.target as Element|null
      if(!fine.matches||event.pointerType!=='mouse'||!target?.closest||
        target.closest('dialog:modal,input,textarea,select,[contenteditable],.project-visual,.lab-art,.book-body,.screen-lens,.drag-handle,[data-native]')){
        hide();return
      }
      x=event.clientX;y=event.clientY
      let next=target.closest('button,a,[role=button]')?'hover':'idle'
      if(target.closest('.sculpture canvas')){
        const rect=target.getBoundingClientRect()
        const r=Math.min(rect.width,rect.height)/2
        if(Math.hypot(x-rect.left-rect.width/2,y-rect.top-rect.height/2)<r*.84)next='drag'
      }
      if(!visible){
        visible=true;ox=x;oy=y
        root.classList.add('pointer-on')
        orbit.style.transform='translate3d('+ox+'px,'+oy+'px,0)'
      }
      if(next!==mode){mode=next;cursor.dataset.mode=mode}
      core.style.transform='translate3d('+x+'px,'+y+'px,0)'
      if(!frame)frame=requestAnimationFrame(render)
    }
    const down=()=>cursor.classList.add('pressed')
    const up=()=>cursor.classList.remove('pressed')
    const modalChange=new MutationObserver(()=>{if(document.querySelector('dialog:modal'))hide()})
    modalChange.observe(document.body,{attributes:true,subtree:true,attributeFilter:['open']})
    document.addEventListener('pointermove',move,{passive:true})
    document.addEventListener('pointerdown',down)
    document.addEventListener('pointerup',up)
    root.addEventListener('pointerleave',hide)
    window.addEventListener('blur',hide)
    window.addEventListener('keydown',hide)
    fine.addEventListener('change',hide)
    return ()=>{
      hide();cancelAnimationFrame(frame);modalChange.disconnect()
      document.removeEventListener('pointermove',move)
      document.removeEventListener('pointerdown',down)
      document.removeEventListener('pointerup',up)
      root.removeEventListener('pointerleave',hide)
      window.removeEventListener('blur',hide)
      window.removeEventListener('keydown',hide)
      fine.removeEventListener('change',hide)
    }
  },[reduced,path])
  return <div className="dr-cursor" ref={ref} aria-hidden="true">
    <div className="cursor-point"><span/></div>
    <div className="cursor-orbit"><div className="cursor-ring">
      <MoveHorizontal size={18}/>
      <div className="pointer-legend">{Array.from('DRAG TO ROTATE • DRAG TO ROTATE • ').map((c,i)=>
        <span key={i} style={varStyle({'--a':i*360/34+'deg'})}>{c}</span>)}</div>
    </div></div>
  </div>
}
