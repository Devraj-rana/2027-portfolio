import {monogramPath} from './mark'

function rng(){
  let v=8071997
  return ()=>{
    v=(Math.imul(v,1664525)+1013904223)>>>0
    return v/4294967296
  }
}
export function seeds(count:number){
  const rand=rng()
  return Float32Array.from({length:count*4},()=>rand())
}

/** Evenly sample ink from the actual local font and the portfolio's vector DR. */
export function lettering(count:number,compact:boolean,mark=false){
  const canvas=document.createElement('canvas')
  const c=canvas.getContext('2d',{willReadFrequently:true})!
  const font='640 170px Inter, Arial, sans-serif'
  const words=compact?['DEVRAJ','RANA']:['DEVRAJ RANA']
  c.font=font
  const gap=compact?3:6
  const widths=words.map(s=>Array.from(s).reduce((n,ch)=>n+c.measureText(ch).width+gap,0)-gap)
  const width=canvas.width=mark?640:Math.ceil(Math.max(...widths))+8
  const height=canvas.height=mark?340:words.length*156
  if(mark){
    c.scale(10,10)
    c.fill(new Path2D(monogramPath))
  }else{
    c.font=font
    words.forEach((s,i)=>{
      let x=(width-widths[i])/2
      for(const ch of s){
        c.fillText(ch,x,i*156+137)
        x+=c.measureText(ch).width+gap
      }
    })
  }
  const pixels=c.getImageData(0,0,width,height).data
  const ink:number[]=[]
  for(let i=0;i<width*height;i++)if(pixels[i*4+3]>100)ink.push(i)
  const random=rng()
  const result=new Float32Array(count*2)
  for(let i=0;i<count;i++){
    const pos=ink[Math.floor((i+random())*ink.length/count)]||0
    result[i*2]=(pos%width+random())/width-.5
    result[i*2+1]=(height*.5-Math.floor(pos/width)-random())/width
  }
  // Uncorrelated source and destination positions give a natural dispersion.
  for(let i=count-1;i>0;i--){
    const j=Math.floor(random()*(i+1))
    const x=result[i*2],y=result[i*2+1]
    result[i*2]=result[j*2];result[i*2+1]=result[j*2+1]
    result[j*2]=x;result[j*2+1]=y
  }
  return result
}
