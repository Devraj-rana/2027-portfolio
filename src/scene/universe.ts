import vertex from './field.vert?raw'
import fragment from './field.frag?raw'
import {lettering,seeds} from './points'
import {basicSky,paintDust} from './skies'
import {clamp,type FlightFrame} from './flight'

export type Camera={frame:FlightFrame;paused:boolean;compact:boolean;reduced:boolean}

function programFor(gl:WebGL2RenderingContext){
  const p=gl.createProgram()!
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
    const s=gl.createShader(type)!
    gl.shaderSource(s,source)
    gl.compileShader(s)
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s)??'Shader error')
    gl.attachShader(p,s)
    gl.deleteShader(s)
  }
  gl.linkProgram(p)
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)??'Shader link error')
  gl.useProgram(p)
  return p
}

function particles(canvas:HTMLCanvasElement,camera:Camera){
  const gl=canvas.getContext('webgl2',{alpha:true,powerPreference:'high-performance',antialias:false,depth:false})
  if(!gl)return
  const program=programFor(gl)
  const attr=(id:number,size:number,data:Float32Array)=>{
    const buffer=gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
    gl.enableVertexAttribArray(id)
    gl.vertexAttribPointer(id,size,gl.FLOAT,false,0,0)
    return buffer
  }
  const reducedBudget=window.innerWidth<=760||navigator.hardwareConcurrency<=4
  const count=reducedBudget?47000:97000
  const cols=reducedBudget?211:337,rows=reducedBudget?114:167
  const buffers=[attr(0,4,seeds(count)),attr(1,2,lettering(count,camera.compact)),attr(2,2,lettering(count,false,true))]
  const key=(name:string)=>gl.getUniformLocation(program,name)
  const u=Object.fromEntries(['layer','src','dst','cols','rows','aspect','viewHeight','dpr','clock','progress','blend','fly','compact','opening','light','aim','wakes[0]','impact'].map(n=>[n,key(n)]))
  gl.enable(gl.BLEND)
  gl.disable(gl.DEPTH_TEST)
  gl.uniform1i(u.cols,cols)
  gl.uniform1i(u.rows,rows)
  const counts=[reducedBudget?2700:4800,cols*rows,reducedBudget?16400:38800,count,reducedBudget?620:1240]
  return {
    rebuild(){
      gl.bindBuffer(gl.ARRAY_BUFFER,buffers[1])
      gl.bufferData(gl.ARRAY_BUFFER,lettering(count,camera.compact),gl.STATIC_DRAW)
    },
    resize(w:number,h:number){
      const dpr=Math.min(devicePixelRatio,reducedBudget?1.6:1.8,Math.sqrt(3200000/(w*h)))
      canvas.width=Math.round(w*dpr)
      canvas.height=Math.round(h*dpr)
      gl.viewport(0,0,canvas.width,canvas.height)
      // Sample fewer points when projected onto a smaller screen. A desktop
      // resized to phone width should not burn out the strokes in the initials.
      const density=clamp(Math.min(w/1180,h/690),.29,1)
      counts[0]=Math.min(reducedBudget?2700:4800,Math.round(4800*density))
      counts[2]=Math.min(reducedBudget?16400:38800,Math.round(38800*density))
      counts[3]=Math.min(count,Math.round(97000*density))
      gl.uniform1f(u.dpr,dpr*clamp(Math.min(h/800,w/870),.82,1.48))
      gl.uniform1f(u.aspect,w/h)
      gl.uniform1f(u.viewHeight,h)
    },
    draw(t:number,entrance:number,x:number,y:number,trail:Float32Array,shock:Float32Array,day:boolean){
      const f=camera.frame
      gl.clearColor(0,0,0,0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.blendFuncSeparate(gl.SRC_ALPHA,day?gl.ONE_MINUS_SRC_ALPHA:gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
      gl.uniform1f(u.clock,t)
      gl.uniform1f(u.progress,f.place)
      gl.uniform1f(u.opening,entrance)
      gl.uniform1f(u.fly,f.speed)
      gl.uniform1f(u.blend,f.mix)
      gl.uniform1f(u.compact,camera.compact?1:0)
      gl.uniform1f(u.light,day?1:0)
      gl.uniform1i(u.src,f.from)
      gl.uniform1i(u.dst,f.to)
      gl.uniform2f(u.aim,x,y)
      gl.uniform3fv(u['wakes[0]'],trail)
      gl.uniform3fv(u.impact,shock)
      counts.forEach((vertices,layer)=>{
        if(layer===4&&f.speed<.015)return
        gl.uniform1i(u.layer,layer)
        gl.drawArrays(layer===4?gl.LINES:gl.POINTS,0,vertices)
      })
    },
    dispose(){
      for(const buffer of buffers)gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    }
  }
}

export function universe(stage:HTMLElement,camera:Camera){
  const canvas=stage.querySelector<HTMLCanvasElement>('.cosmos')!
  const dust=stage.querySelector<HTMLCanvasElement>('.stardust')!
  paintDust(dust)
  const trail=new Float32Array(18),shock=new Float32Array([0,0,3])
  let width=1,height=1,frame=0,disposed=false
  let start=0,previous=0,t=0,px=0,py=0,ax=0,ay=0,active=0
  let gpu:ReturnType<typeof particles>
  let fallback:ReturnType<typeof basicSky>
  function enableBasicSky(){
    stage.dataset.field='simple'
    fallback??=basicSky(stage.querySelector<HTMLCanvasElement>('.sky-fallback canvas')!)
    fallback?.resize(width,height)
  }
  let small=camera.compact,dirty=true
  const root=document.documentElement
  function init(){
    try{gpu=particles(canvas,camera)}
    catch(e){console.warn('Using the lightweight sky.',e)}
    if(gpu){
      stage.dataset.field='ready'
      fallback=undefined
    }else enableBasicSky()
  }
  const size=()=>{
    width=Math.max(1,stage.clientWidth)
    height=Math.max(1,stage.clientHeight)
    gpu?.resize(width,height)
    fallback?.resize(width,height)
    dirty=true
  }
  const draw=(now:number)=>{
    frame=0
    if(disposed||document.hidden)return
    const intro=root.dataset.intro
    if(intro==='load'||camera.paused){previous=0;return}
    if(!start)start=now
    const dt=Math.min(.08,(now-(previous||now-16))*.001)
    const still=camera.reduced
    if(!still&&previous&&dt<(fallback ? .03 : .014)){queue();return}
    previous=now
    if(!still)t+=dt
    if(small!==camera.compact){small=camera.compact;gpu?.rebuild()}
    const ease=1-Math.exp(-dt*5)
    ax=still?0:ax+(px-ax)*ease
    ay=still?0:ay+(py-ay)*ease
    stage.style.setProperty('--axis-x',ax.toFixed(4))
    stage.style.setProperty('--axis-y',ay.toFixed(4))
    const enter=still?1:1-Math.pow(1-clamp((now-start)/1650),3)
    for(let i=15;i>=3;i-=3){
      trail[i]+=(trail[i-3]-trail[i])*Math.min(1,dt*22)
      trail[i+1]+=(trail[i-2]-trail[i+1])*Math.min(1,dt*22)
      trail[i+2]=trail[i-1]*.69
    }
    trail[0]=px*width/height;trail[1]=py;trail[2]=still?0:active
    active=Math.max(0,active-dt*.85)
    shock[2]=still?3:shock[2]+dt
    const isDay=root.dataset.theme==='light'
    gpu?.draw(t,enter,ax,ay,trail,shock,isDay)
    fallback?.draw(camera.frame,t,ax,ay,isDay)
    dirty=false
    if(!still)queue()
  }
  function queue(){
    if(!frame&&!disposed&&(!camera.reduced||dirty))frame=requestAnimationFrame(draw)
  }
  const invalidate=()=>{dirty=true;queue()}
  const target=(e:PointerEvent)=>{
    px=2*e.clientX/width-1
    py=1-2*e.clientY/height
    active=1
  }
  const pulse=(e:Event)=>{
    const [x,y]=(e as CustomEvent<number[]>).detail
    shock.set([(x*2-width)/height,1-y*2/height,0])
    if(!camera.reduced)stage.animate([{filter:'brightness(1.12)'},{filter:'brightness(1)'}],{duration:420})
  }
  const abort=new AbortController(),{signal}=abort
  stage.addEventListener('pointermove',target,{signal})
  stage.addEventListener('pointerleave',()=>{px=py=0;active=0},{signal})
  stage.addEventListener('dr-pulse',pulse,{signal})
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    gpu=undefined
    enableBasicSky()
    invalidate()
  },{signal})
  canvas.addEventListener('webglcontextrestored',()=>{init();size();invalidate()},{signal})
  document.addEventListener('visibilitychange',invalidate,{signal})
  const watch=new MutationObserver(invalidate)
  watch.observe(root,{attributes:true,attributeFilter:['data-intro','data-theme','data-motion']})
  const resize=new ResizeObserver(()=>{size();invalidate()})
  resize.observe(stage)
  init()
  size()
  queue()
  document.fonts.load('640 170px Inter','DEVRAJ RANA').then(()=>{
    if(!disposed){gpu?.rebuild();invalidate()}
  }).catch(()=>{})
  return {invalidate,dispose(){
    disposed=true
    abort.abort()
    cancelAnimationFrame(frame)
    watch.disconnect()
    resize.disconnect()
    gpu?.dispose()
  }}
}
