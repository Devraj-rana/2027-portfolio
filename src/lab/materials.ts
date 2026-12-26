import {
  BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, Mesh, OrthographicCamera,
  PlaneGeometry, Scene, ShaderMaterial, Texture, TextureLoader, Vector2, Vector3, WebGLRenderer,
} from 'three'
import glassVertex from './glass.vert?raw'
import glassFragment from './glass.frag?raw'
import satinVertex from './satin.vert?raw'
import satinFragment from './satin.frag?raw'
import optics from './optics.frag?raw'
import {fracture} from './fracture'
import {art} from '../content'
import {asset} from '../runtime'

export type MaterialKind='glass'|'silk'|'water'|'lens'
export type Gesture={x:number;y:number;down:boolean}
const flatVertex='varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }'

function shards(x:number,y:number,aspect:number){
  const geo=new BufferGeometry()
  const pos:number[]=[],centers:number[]=[],random:number[]=[],bary:number[]=[]
  for(const shard of fracture(x,y,aspect)){
    shard.vertices.forEach(([px,py],i)=>{
      pos.push(px,py,0)
      centers.push(...shard.center)
      random.push(...shard.random)
      bary.push(i===0?1:0,i===1?1:0,i===2?1:0)
    })
  }
  geo.setAttribute('position',new BufferAttribute(new Float32Array(pos),3))
  geo.setAttribute('aCenter',new BufferAttribute(new Float32Array(centers),2))
  geo.setAttribute('aRandom',new BufferAttribute(new Float32Array(random),3))
  geo.setAttribute('aBary',new BufferAttribute(new Float32Array(bary),3))
  return geo
}

function silkPrint(aspect:number,plain=false){
  const c=document.createElement('canvas')
  c.width=plain?8:Math.min(1800,Math.round(2000*aspect))
  c.height=plain?8:Math.round(c.width/aspect)
  const ctx=c.getContext('2d')!
  const w=c.width, h=c.height, s=Math.min(w,h)
  ctx.fillStyle='#000'
  ctx.fillRect(0,0,w,h)
  if(plain)return new CanvasTexture(c)
  ctx.textAlign='center'
  ctx.fillStyle='#fff'
  ctx.font='italic '+s*.36+'px Georgia,serif'
  ctx.fillText('Silk',w/2,h*.59)
  ctx.font=s*.018+'px monospace'
  ctx.fillText('D E V R A J    /    S T U D Y   0 2',w/2,h*.70)
  ctx.translate(w*.5,h*.28)
  ctx.lineWidth=s*.002
  ctx.strokeStyle='#fff'
  for(let i=0;i<14;i++){
    ctx.rotate(Math.PI/7)
    ctx.beginPath()
    ctx.ellipse(0,-s*.035,s*.015,s*.037,0,0,Math.PI*2)
    ctx.stroke()
  }
  return new CanvasTexture(c)
}

/** Each mount owns its GPU resources and goes idle when the work leaves the viewport. */
export function runMaterial(canvas:HTMLCanvasElement,kind:MaterialKind,input:Gesture,reduced:boolean,ready:()=>void,failed:()=>void,ambient=false,textureURL?:string){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
  if(!gl)throw new Error('WebGL2 unavailable')
  const renderer=new WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
  renderer.setClearColor(0x000000,0)
  const camera=new OrthographicCamera(-1,1,1,-1,0,2)
  const scene=new Scene()
  const glass=kind==='glass',silk=kind==='silk',water=kind==='water',lens=kind==='lens'
  const waves=Array.from({length:12},()=>new Vector3(0,0,-5))
  const uniforms={
    uTime:{value:0},uAspect:{value:1},uPointer:{value:new Vector2(.5,.5)},uPress:{value:0},
    uTexture:{value:null as Texture|null},uCrop:{value:new Vector2(1,1)},uWaves:{value:waves},
    uSource:{value:new Vector2(.53,.56)},uBreak:{value:0},
  }
  const material=new ShaderMaterial({
    uniforms,vertexShader:glass?glassVertex:silk?satinVertex:flatVertex,
    fragmentShader:glass?glassFragment:silk?satinFragment:optics,
    defines:lens?{LENS:1,...(textureURL?{MAGNIFIER:1}:{})}:{},side:DoubleSide,transparent:false,
  })
  const mesh=new Mesh<BufferGeometry,ShaderMaterial>(silk?new PlaneGeometry(2,2,195,138):new PlaneGeometry(2,2),material)
  mesh.frustumCulled=false
  scene.add(mesh)
  const loader=new TextureLoader()
  let visible=false,disposed=false,frame=0,start=0,time=0,reported=false,aspect=1
  let waveIndex=0,lastWave=-12,autoDrop=-4,source=0,broken=false,nextDrop=0,target=0
  const images=textureURL?[textureURL]:lens?['relay','signal','passage','still']:[glass?'still':art[0]]
  const cache=new Map<string,Texture>()
  function refresh(){
    if(!frame && !disposed && visible && !document.hidden)frame=requestAnimationFrame(draw)
  }
  function crop(){
    const tex=uniforms.uTexture.value
    if(!tex?.image||silk)return
    const img=tex.image as HTMLImageElement
    const ar=img.width/img.height
    uniforms.uCrop.value.set(Math.min(aspect/ar,1),Math.min(ar/aspect,1))
  }
  function load(){
    const key=images[source]
    const cached=cache.get(key)
    if(cached){uniforms.uTexture.value=cached;crop();refresh();return}
    const pending=loader.load(textureURL||asset('/lab/'+key+'.webp'),tex=>{
      if(disposed){tex.dispose();return}
      if(images[source]!==key)return
      uniforms.uTexture.value=tex
      crop();refresh()
    },undefined,failed)
    cache.set(key,pending)
  }
  function replaceGlass(x:number,y:number){
    uniforms.uSource.value.set(x,y)
    mesh.geometry.dispose()
    mesh.geometry=shards(x,y,aspect)
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    aspect=w/h
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,ambient?1.25:1.65,Math.sqrt((ambient?1200000:1900000)/(w*h))))
    renderer.setSize(w,h,false)
    uniforms.uAspect.value=aspect
    if(glass)replaceGlass(uniforms.uSource.value.x,uniforms.uSource.value.y)
    if(silk){
      uniforms.uTexture.value?.dispose()
      uniforms.uTexture.value=silkPrint(aspect,ambient)
    }
    crop();refresh()
  }
  function drop(x:number,y:number){
    waves[waveIndex++%waves.length].set(x,y,time)
    lastWave=time;refresh()
  }
  function move(){
    if(water && time-lastWave>.087)drop(input.x,input.y)
    refresh()
  }
  function activate(){
    if(glass){
      broken=!broken
      if(broken && uniforms.uBreak.value===0){
        const safe=(n:number)=>Math.max(.04,Math.min(.96,n))
        replaceGlass(safe(input.x),safe(input.y))
      }
      target=broken?1:0
      if(reduced)uniforms.uBreak.value=target
    }else if(lens){
      source=(source+1)%images.length
      load()
    }else if(water)drop(input.x,input.y)
    else if(silk)uniforms.uPress.value=1
    refresh()
  }
  function draw(now:number){
    frame=0
    if(disposed || !visible || document.hidden || gl!.isContextLost())return
    if(!uniforms.uTexture.value?.image)return
    const dt=start?Math.min(.056,(now-start)/1000):.016
    start=now
    time+=dt
    const snap=reduced?1:1-Math.exp(-dt*12)
    const pointer=uniforms.uPointer.value
    pointer.x+=(input.x-pointer.x)*snap
    pointer.y+=(input.y-pointer.y)*snap
    uniforms.uPress.value+=((input.down?1:0)-uniforms.uPress.value)*snap
    uniforms.uTime.value=silk&&reduced?0:time
    if(water && !reduced && time-autoDrop>4 && time-lastWave>2.85){
      const coords=[[.51,.37],[.32,.42],[.72,.28],[.46,.2]][nextDrop++%4]
      drop(coords[0],coords[1]);autoDrop=time
    }
    const b=uniforms.uBreak
    b.value=Math.max(0,Math.min(1,b.value+dt*(broken?.77:-1.11)))
    renderer.render(scene,camera)
    if(!reported){ready();reported=true}
    const moving=Math.abs(pointer.x-input.x)+Math.abs(pointer.y-input.y)>.0006 || Math.abs(uniforms.uPress.value-Number(input.down))>.002
    if((!reduced && (silk||water)) || (water && time-lastWave<3.5) || b.value!==target || moving)refresh()
    else start=0
  }

  const size=new ResizeObserver(resize)
  size.observe(canvas)
  const view=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    if(visible){start=0;refresh()}
  })
  view.observe(canvas)
  function resume(){start=0;refresh()}
  document.addEventListener('visibilitychange',resume)
  canvas.addEventListener('webglcontextlost',failed)
  const recovered=()=>{reported=false;resume()}
  canvas.addEventListener('webglcontextrestored',recovered)
  resize()
  if(!silk)load()
  return {activate,move,dispose(){
    disposed=true;cancelAnimationFrame(frame)
    canvas.removeEventListener('webglcontextlost',failed)
    canvas.removeEventListener('webglcontextrestored',recovered)
    document.removeEventListener('visibilitychange',resume)
    size.disconnect();view.disconnect()
    cache.forEach(tex=>tex.dispose())
    if(silk)uniforms.uTexture.value?.dispose()
    material.dispose();mesh.geometry.dispose();renderer.dispose()
  }}
}
