import {
  BufferAttribute, BufferGeometry, DoubleSide, Mesh, PerspectiveCamera, Scene, ShaderMaterial,
  WebGLRenderer,
} from 'three'
import vertexShader from './form.vert?raw'
import fragmentShader from './form.frag?raw'

/** Parameter grid with separate charts for the disconnected rings. */
function surface(hoops: boolean, compact: boolean) {
  const geometry = new BufferGeometry()
  const positions: number[] = [], uv: number[] = [], indices: number[] = []
  const count = hoops ? 16 : 1
  const columns = hoops ? (compact ? 72 : 114) : (compact ? 232 : 370)
  const rows = hoops ? (compact ? 12 : 20) : (compact ? 92 : 156)
  for(let chart=0;chart<count;chart++){
    for(let x=0;x<=columns;x++){
      for(let y=0;y<=rows;y++){
        const n=positions.length/3
        positions.push(0,0,x===0?1:x===columns?-1:0)
        uv.push((chart+x/columns)/count, y/rows)
        if(x<columns && y<rows) indices.push(n,n+rows+1,n+1, n+1,n+rows+1,n+rows+2)
      }
    }
  }
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions),3))
  geometry.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2))
  geometry.setIndex(indices)
  return geometry
}

type Inputs = {
  paused?: boolean;
  form: number; x: number; y: number; scroll: number; dragX: number; dragY: number;
  pulse: number; reduced: boolean; dragging: boolean
}

export function createSculpture(canvas: HTMLCanvasElement, controls: Inputs, ready: () => void){
  const gl = canvas.getContext('webgl2', {alpha:true,antialias:true,powerPreference:'high-performance'})
  if(!gl) throw new Error('WebGL2 unavailable')
  const renderer = new WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
  renderer.setClearColor(0x000000,0)
  const scene = new Scene()
  const camera = new PerspectiveCamera(35,1,.1,50)
  camera.position.z=8.1
  const small = window.innerWidth<800 || navigator.hardwareConcurrency<=4
  const sheets = surface(false,small)
  let rings: BufferGeometry | undefined
  const uniforms = {
    uTime: {value:0}, uScroll:{value:0}, uForm:{value:controls.form}, uSpin:{value:0}, uPulse:{value:0},
  }
  const material = new ShaderMaterial({vertexShader,fragmentShader,uniforms,side:DoubleSide})
  const mesh = new Mesh(sheets,material)
  mesh.frustumCulled=false
  scene.add(mesh)

  let frame=0,visible=false,disposed=false,started=false,last=0,time=0
  let rotY=0,rotX=0,mx=0,my=0,scroll=0,transition=1,form=controls.form
  let ratio=Math.min(small?1.25:1.65,window.devicePixelRatio)
  let slow=0,total=0
  const resize=()=>{
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight)
    renderer.setPixelRatio(ratio)
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    camera.fov=2*Math.atan(2.54/(camera.position.z*Math.min(1,camera.aspect)))*180/Math.PI
    camera.updateProjectionMatrix()
    invalidate()
  }

  function invalidate(){
    if(!disposed && visible && !document.hidden && !frame) frame=requestAnimationFrame(render)
  }
  function render(now: number){
    frame=0
    if(!visible || disposed || controls.paused || document.hidden || gl!.isContextLost())return
    const delta=last?Math.min(.07,(now-last)*.001):0
    last=now
    const still=controls.reduced
    if(!still) time+=delta
    const ease=still?1:1-Math.exp(-delta*(controls.dragging?20:6.9))
    mx+=(controls.x-mx)*ease
    my+=(controls.y-my)*ease
    rotY+=(controls.dragX-rotY)*ease
    rotX+=(controls.dragY-rotX)*ease
    scroll+=(controls.scroll-scroll)*ease
    if(form!==controls.form){
      transition=still?0:Math.max(0,transition-delta*3.8)
      if(transition<=0){
        form=controls.form
        uniforms.uForm.value=form
      }
    } else { transition=still?1:Math.min(1,transition+delta*2.2) }
    if(form===2 && !rings) rings=surface(true,small)
    mesh.geometry = form===2 ? rings! : sheets
    const u = still?0:time
    const m=still?0:1
    const enter=1-transition
    const base = [.838,.952,.959,.954][form]
    mesh.scale.setScalar(base*(1-.83*enter**2)*(1.+.068*scroll*m+.035*controls.pulse))
    mesh.rotation.set(
      .16+Math.sin(u*.27)*.16+my*.26*m+rotX+.54*scroll*m,
      -.15+.32*Math.sin(u*.25)+mx*.42*m+rotY+1.11*scroll*m-enter*1.47,
      -.28+.15*Math.sin(u*.24)+enter*1.1+scroll*.32*m
    )
    mesh.position.y=m*.038*Math.sin(u*.79) + (form===0?.052:0)
    uniforms.uSpin.value=mx*m
    uniforms.uScroll.value=scroll*m
    uniforms.uTime.value=u
    uniforms.uPulse.value=controls.pulse
    controls.pulse*=Math.exp(-delta*4.6)
    renderer.render(scene,camera)
    if(!started){started=true;ready()}
    if(!still && delta>0 && total<65){total++;if(delta>.033)slow++}
    if(total===65){
      total++
      if(slow>24 && ratio>.82){ ratio=Math.max(.82,ratio*.75); resize() }
    }
    if(!still || form!==controls.form || transition<1 || controls.pulse>.004) invalidate()
  }
  const observer = new IntersectionObserver(([item])=>{
    visible=item.isIntersecting
    last=0
    if(visible)invalidate()
  })
  observer.observe(canvas)
  const sizer = new ResizeObserver(resize)
  sizer.observe(canvas)
  resize()
  function resume(){last=0;invalidate()}
  document.addEventListener('visibilitychange',resume)
  canvas.addEventListener('webglcontextrestored',resume)
  return {
    invalidate,
    destroy(){
      disposed=true
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange',resume)
      canvas.removeEventListener('webglcontextrestored',resume)
      observer.disconnect()
      sizer.disconnect()
      material.dispose()
      sheets.dispose()
      rings?.dispose()
      renderer.dispose()
    },
  }
}
