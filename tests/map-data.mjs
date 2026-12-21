import assert from 'node:assert/strict'
import fs from 'node:fs'
import {ways,buildings,terrain} from '../src/data/district.js'

export function testMapData(){
  const read=file=>JSON.parse(fs.readFileSync(new URL('../reference/valparaiso/'+file+'.json',import.meta.url),'utf8'))
  const source=read('streets').ways
  const footprints=read('buildings').buildings
  assert.equal(ways.length,1111)
  assert.equal(ways.filter(w=>w.kind==='steps').length,176)
  assert.equal(buildings.length,2020)
  for(const w of source)if([378016014,378016015,378016016].includes(w.id))delete w.name
  for(const b of footprints)delete b.name
  assert.deepEqual(ways,source)
  assert.deepEqual(buildings,footprints)
  assert.deepEqual(terrain,read('elevation'))
}
