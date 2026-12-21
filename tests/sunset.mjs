import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {readSave,writeSave,sanitize} from '../src/storage.js'
import {model} from '../src/session.js'
import {adjust} from '../src/ui/form.js'
import {Batch} from '../src/mesh.js'
import {setLight,skyLight} from '../src/light.js'
import {shadowBounds} from '../src/sun.js'
import {power} from '../src/city/power.js'
import {lampGrid} from '../src/city/glow.js'
import {lamps} from '../src/plaza/square.js'
import {point,COURSES} from '../src/route.js'

export function lightingTests(test){
  test('dusk selection survives storage and daylight remains the default',()=>{
    let data
    const storage={getItem:()=>data,setItem:(k,v)=>{data=v}}
    assert.equal(readSave(storage).settings.light,'day')
    assert.equal(sanitize({settings:{light:'twilight'}}).settings.light,'day')
    const m=model(new URLSearchParams('light=dusk'))
    assert.equal(m.settings.light,'dusk')
    adjust(m,'light',1)
    assert.equal(m.settings.light,'day')
    adjust(m,'light',-1)
    assert.equal(m.settings.light,'dusk')
    writeSave(m,storage)
    assert.equal(readSave(storage).settings.light,'dusk')
  })
  for(const {name,id,finish} of COURSES){
    test(name+' lies in the detailed sun map at both hours',()=>{
      const d=skyLight.solar.value
      for(const mode of ['dusk','day']){
        setLight(mode)
        assert.equal(skyLight.solar.value,d)
        assert.ok(d.y>.2&&(d.y<.35)===(mode==='dusk'))
        const {center,halfWidth,halfHeight}=shadowBounds(id,mode==='dusk')
        const right=new Vector3(0,1,0).cross(d).normalize()
        const up=d.clone().cross(right)
        for(let s=-5;s<=finish+34;s++){
          const {x,y,z}=point(id,s)
          const p=new Vector3(x,y,z).sub(center)
          assert.ok(Math.abs(p.dot(right))+9<halfWidth*.96)
          assert.ok(Math.abs(p.dot(up))+9<halfHeight*.96)
          assert.ok(Math.abs(p.dot(d))+80<840)
        }
      }
    })
    test(name+' street and plaza lamps illuminate their own cell',()=>{
      const lights=[],m=new Batch()
      power(id,()=>m,lights)
      lamps(id,{batch:()=>m,print:()=>m,art:{}},lights)
      const grid=lampGrid(lights)
      const {data,width}=grid.image
      assert.ok(lights.filter(x=>x.globe).length>=27&&lights.length>=55)
      for(const {bulb:[x,y,z],arm,globe} of lights){
        if(arm)continue
        const i=Math.floor(x/3)+width/2,j=Math.floor(z/3)+width/2
        const k=4*(j*width+i)
        assert.equal(data[k+3],globe?2:1)
        assert.ok(Math.hypot(data[k]-x,data[k+1]-y,data[k+2]-z)<.001)
      }
      grid.dispose()
    })
  }
}
