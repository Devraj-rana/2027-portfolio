type Point = [number,number]
const tau=2*Math.PI
export interface Shard {
  vertices: [Point,Point,Point]
  center: Point
  random: [number,number,number]
}

/** Build concentric rings around the actual impact, ending exactly on the frame.
 * The corners each have a spoke, so the outside polygon covers the full image. */
export function fracture(cx:number,cy:number,aspect:number,seed=397): Shard[] {
  let s=seed
  const rand=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}
  const count=15
  const angles=[0,1].flatMap(x=>[0,1].map(y=>(Math.atan2(y-cy,(x-cx)*aspect)+tau)%tau))
  for(let i=0;i<count;i++){
    const a=(i+rand()*.62)*tau/count
    if(angles.every(other=>Math.abs(a-other)>.057&&Math.abs(a-other)<tau-.057))angles.push(a)
  }
  angles.sort((a,b)=>a-b)
  const edges=angles.map(angle=>{
    const dx=Math.cos(angle)/aspect,dy=Math.sin(angle)
    const kx=dx>0?(1-cx)/dx:-cx/dx
    const ky=dy>0?(1-cy)/dy:-cy/dy
    const k=Math.min(kx,ky)
    return [dx*k,dy*k] as Point
  })
  const shards:Shard[]=[]
  const push=(a:Point,b:Point,c:Point)=>shards.push({
    vertices:[a,b,c],
    center:[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3],
    random:[rand(),rand(),rand()],
  })
  let prev:Point[]=[]
  for(const radius of [.067,.18,.40,.71,1]){
    const next:Point[]=edges.map(([dx,dy])=>{
      const d=radius===1?1:radius*(.79+.39*rand())
      return [cx+dx*d,cy+dy*d]
    })
    next.forEach((a,i)=>{
      const j=(i+1)%next.length,b=next[j]
      if(!prev.length)push([cx,cy],a,b)
      else if(rand()>.5){
        push(prev[i],a,b);push(prev[i],b,prev[j])
      }else{
        push(prev[i],a,prev[j]);push(a,b,prev[j])
      }
    })
    prev=next
  }
  return shards
}
