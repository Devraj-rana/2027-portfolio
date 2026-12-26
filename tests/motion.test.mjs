import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {nameLine} from '../src/nameMotion.ts'
import {sceneState,glideTime,glideEase} from '../src/scrollMotion.ts'

test('The wordmark has variable weight masters and keeps each row the same width as it moves',async()=>{
  const font=await readFile('src/fonts/rana-display.woff')
  const tags=Array.from({length:font.readUInt16BE(12)},(_,i)=>font.toString('ascii',44+20*i,48+20*i))
  for(const tag of ['fvar','gvar','STAT'])assert.ok(tags.includes(tag),tag)
  const widths=[84,69,67,41,64,24]
  const total=widths.reduce((a,b)=>a+b)
  for(const row of [0,1]){
    for(let i=0;i<=100;i++){
      const t=i/100
      const frame=nameLine(widths,row,t,.9,t,1-t,t)
      let dx=0
      frame.forEach((g,j)=>{
        assert.ok(g.weight>=120&&g.weight<=900)
        assert.ok(Math.abs(g.offset-dx)<.001)
        dx+=widths[j]*(g.stretch-1)
      })
      assert.ok(Math.abs(dx)/total<1e-6)
    }
  }
  const focused=nameLine(widths,0,.1,1,1,1,0)
  assert.ok(focused[0].weight>focused[5].weight)
  const rest=nameLine(widths,1,.5,0,1,1,0)
  assert.ok(rest.every(g=>g.stretch===1&&g.lift===0&&g.weight===500))
})

test('Scroll choreography stays bounded, reversible and independent of frame rate',()=>{
  for(const kind of ['hero','project','work','portal','story','footer','case']){
    const calculate=top=>sceneState(kind,top,830,740)
    const forward=Array.from({length:81},(_,i)=>calculate(1200-i*30))
    const reverse=Array.from({length:81},(_,i)=>calculate(-1200+i*30))
    assert.deepEqual(forward,reverse.reverse())
    forward.forEach((frame,i)=>{
      for(const [key,value] of Object.entries(frame)){
        const parallax=key==='depth'||key==='drift'
        assert.ok(value<1.00001&&value>=(parallax?-1:0))
        if(i&&!parallax)assert.ok(value>=forward[i-1][key])
      }
    })
  }
  assert.equal(sceneState('hero',-740,1100,740).progress,1)
  assert.equal(sceneState('portal',0,1000,740).opening,1)
})

test('Scroll travel is symmetric, capped and eases into a complete stop',()=>{
  assert.equal(glideTime(860),glideTime(-860))
  assert.ok(glideTime(500)<glideTime(1300))
  assert.ok(glideTime(1e6)<=1.45)
  assert.equal(glideEase(-1),0)
  assert.equal(glideEase(1.1),1)
  for(let i=1;i<=100;i++)assert.ok(glideEase(i/100)>=glideEase((i-1)/100))
  assert.ok(1-glideEase(.99)<1e-5)
})
