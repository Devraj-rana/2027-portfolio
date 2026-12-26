// A tiny, reproducible TrueType/WOFF writer for the original lettering. Node.js only.
import {writeFileSync} from 'node:fs'
import {deflateSync} from 'node:zlib'
import {outlines} from './lettering.mjs'
import {light,black} from './weights.mjs'

const cat = (...buffers) => Buffer.concat(buffers)
const b16 = (...values) => {
  const b=Buffer.alloc(values.length*2)
  values.forEach((v,i)=>b.writeUInt16BE(v&65535,i*2))
  return b
}
const b32 = (...values) => {
  const b=Buffer.alloc(values.length*4)
  values.forEach((v,i)=>b.writeUInt32BE(v>>>0,i*4))
  return b
}
const pad = b => cat(b,Buffer.alloc((4-b.length%4)%4))
const sum = b => {
  let n=0
  for(let i=0;i<b.length;i+=4)n=(n+b.readUInt32BE(i))>>>0
  return n
}

const glyphs=[['',500],...outlines].map(([char,width,...loops])=>{
  const pts=loops.flat(), xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1])
  const minX=pts.length?Math.min(...xs):0
  const maxX=pts.length?Math.max(...xs):0
  const delta=a=>b16(...a.map((p,i)=>p-(a[i-1]||0)))
  let end=-1
  const data=pts.length?pad(cat(
    b16(loops.length,minX,Math.min(...ys),maxX,Math.max(...ys)),
    b16(...loops.map(loop=>(end+=loop.length)),0),
    Buffer.from(pts.map(p=>p[2]?0:1)),delta(xs),delta(ys)
  )):Buffer.alloc(0)
  return {char,width,minX,maxX,data,pts}
})
let offset=0
const loca=glyphs.map(({data})=>{const start=offset;offset+=data.length;return start})
const chars=glyphs.slice(1).map(g=>g.char.codePointAt(0))
const ends=[...chars,65535],n=ends.length,power=2**Math.floor(Math.log2(n))
const sub=b16(4,16+8*n,0,n*2,power*2,Math.log2(power),2*n-2*power,
  ...ends,0,...ends,...chars.map((code,i)=>i+1-code),1,...ends.map(()=>0))
// One 'wght' axis, three drawings. The pen widths are invariant so each
// letter can take a different weight without forcing a line reflow.
const styles=[[120,257],[500,2],[900,258]]
const weight=Buffer.from('wght')
const fvar=cat(b16(1,0,16,2,1,20,styles.length,8),weight,
  b32(...styles.map(([value])=>value*65536)),b16(0,256),
  ...styles.map(([value,name])=>cat(b16(name,0),b32(value*65536))))
const stat=cat(b16(1,1,8,1),b32(20),b16(styles.length),b32(28),b16(2),
  weight,b16(256,0),b16(...styles.map((_,i)=>styles.length*2+i*12)),
  ...styles.map(([value,name])=>cat(b16(1,0,value===500?2:0,name),b32(value*65536))))

const variations=glyphs.map(({char,pts})=>{
  if(!pts.length)return Buffer.alloc(0)
  function deltas(master){
    const drawing=master[char].flat()
    if(drawing.length!==pts.length||pts.length+4>64)throw Error('Incompatible drawing for '+char)
    // All points are explicit. The four phantom points keep the metrics fixed.
    const axis=i=>cat(Buffer.from([0x40|(pts.length+3)]),
      b16(...pts.map((p,n)=>drawing[n][i]-p[i]),0,0,0,0))
    return cat(Buffer.from([0]),axis(0),axis(1))
  }
  const thin=deltas(light),heavy=deltas(black)
  // Two private, embedded peak tuples at -1 and +1 in F2DOT14.
  return pad(cat(b16(2,16,thin.length,0xa000,0xc000,heavy.length,0xa000,0x4000),thin,heavy))
})
const locations=[0]
for(const data of variations)locations.push(locations.at(-1)+data.length)
const start=20+locations.length*4
const gvar=cat(b16(1,0,1,0),b32(start),b16(glyphs.length,1),b32(start),
  b32(...locations),...variations)
const names=[
  [1,'Rana Display'],[2,'Regular'],[3,'Devraj Rana 2.0'],[4,'Rana Display Regular'],
  [5,'Version 2.000'],[6,'RanaDisplay-Regular'],[256,'Weight'],[257,'Thin'],[258,'Black'],
].map(([id,s])=>[id,Buffer.from(s,'utf16le').swap16()])
let nameOffset=0
const os2=cat(
  b16(4,456,500,5,0,650,600,0,75,650,600,0,350,50,270,0),Buffer.alloc(10),
  b32(1,0,0,0),Buffer.from('DRAN'),b16(0xc0,32,118,969,-241,0,969,241),
  b32(1,0),b16(542,730,0,32,1))
const tables={
  'OS/2':os2,
  STAT:stat,
  cmap:cat(b16(0,1,3,1),b32(12),sub),
  fvar,
  glyf:cat(...glyphs.map(g=>g.data)),
  gvar,
  head:cat(b32(65536,131072,0,0x5f0f3cf5),b16(3,1000),b32(0,3800000000,0,3800000000),b16(-59,-202,650,748,0,8,2,1,0)),
  hhea:cat(b32(65536),b16(969,-241,0,676,-59,-14,650,1,0,0,0,0,0,0,0,glyphs.length)),
  hmtx:cat(...glyphs.map(g=>b16(g.width,g.minX))),
  loca:b32(...loca,offset),
  maxp:cat(b32(65536),b16(glyphs.length,64,2,0,0,1,0,0,0,0,0,0,0,0)),
  name:cat(b16(0,names.length,6+12*names.length),...names.map(([id,b])=>{
    const entry=b16(3,1,1033,id,b.length,nameOffset)
    nameOffset+=b.length
    return entry
  }),...names.map(([,b])=>b)),
  post:cat(b32(196608,0),b16(-95,55),Buffer.alloc(20)),
}
const count=Object.keys(tables).length
const hp=2**Math.floor(Math.log2(count))
let pointer=12+16*count
const directory=Object.entries(tables).map(([tag,data])=>{
  const checksum=sum(pad(data))
  const record=cat(Buffer.from(tag),b32(checksum,pointer,data.length))
  pointer+=pad(data).length
  return {tag,data,record,checksum}
})
const sfnt=cat(b32(65536),b16(count,16*hp,Math.log2(hp),16*(count-hp)),...directory.map(d=>d.record),...directory.map(d=>pad(d.data)))
tables.head.writeUInt32BE((0xb1b0afba-sum(sfnt))>>>0,8)
let position=44+20*count
const payload=[]
const toc=directory.map(({tag,data,checksum})=>{
  const zipped=deflateSync(data)
  const chosen=zipped.length<data.length?zipped:data
  const record=cat(Buffer.from(tag),b32(position,chosen.length,data.length,checksum))
  const chunk=pad(chosen)
  position+=chunk.length
  payload.push(chunk)
  return record
})
const font=cat(Buffer.from('wOFF'),b32(65536,position),b16(count,0),b32(sfnt.length),b16(2,0),Buffer.alloc(20),...toc,...payload)
writeFileSync(new URL('../src/fonts/rana-display.woff',import.meta.url),font)
console.log('Rana Display — '+font.length+' bytes')
