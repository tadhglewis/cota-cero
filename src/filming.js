import {point,bounds} from './route.js'
import {clamp} from './math.js'

// Cuts are tied to locations. A slow rider still gets an unbroken shot
// from the lip to the landing. Tripods use a fixed point on the course.
const plan=[
  [0,'chase'],[27,'helmet'],[82,'chase'],[115,'helmet'],[138,'chase'],
  [174,'track',215,1,6],[209,'chase'],[249,'helmet'],[300,'chase'],
  [349,'track',392,1,8],[369,'track',374,-8.8,5,34],[385,'helmet'],[464,'chase'],[549,'helmet'],
  [620,'chase'],[726,'helmet'],[804,'track',850,-1,9],[828.5,'track',828.65,1],[835.2,'chase'],
  [913,'helmet'],[978,'chase'],[1046,'drone'],[1077,'chase'],[1138,'helmet'],
  [1196,'track',1210,8.6,5,32],[1214,'chase'],[1241,'helmet'],[1271,'drone',1285,5.5,9,43],[1287,'chase'],[1361,'helmet'],
  [1414,'chase'],[1487,'helmet'],[1516,'chase'],[1573,'track',1616,1],
  [1607,'helmet'],[1648,'chase'],[1684,'drone'],[1710,'track',1730,-1]
]
const port=[
  [0,'chase'],[46,'helmet'],[108,'chase'],[152,'helmet'],
  [190,'track',217,-1,6],[209,'chase'],[247,'helmet'],[286,'chase'],
  [336,'helmet'],[379,'track',388,9,4,34],[399,'helmet'],[457,'chase'],[496,'helmet'],
  [522,'chase'],[562,'helmet'],[579,'chase'],[630,'helmet'],
  [674,'chase'],[707,'track',750,1,9],[724,'track',734,5.4,4.56,40],[741,'chase'],[783,'helmet'],
  [830,'chase'],[874,'helmet'],[901,'drone',917,-16.5,13.2,32],[930,'chase'],[942,'drone'],[986,'track',1007,-1]
]
export function productionCamera(b){
  const {line,s}=b
  if(b.crash)return {cam:'chase',label:'chase'}
  const [station,view,mount,side,raised,fov]=(line?port:plan).findLast(cut=>cut[0]<=s)
  if(fov){
    const eye=point(line,mount,side),p=point(line,s,b.x)
    return {cam:'scene',label:view,shot:{eye:[eye.x,eye.y+raised,eye.z],at:[p.x,b.y+.91,p.z],pan:0,fov}}
  }
  if(view==='track'){
    if(mount===828.65){
      if(b.y<97.52)return {cam:'chase',label:'chase'}
      const eye=point(line,mount,8.8),r=point(line,s,b.x)
      return {cam:'scene',label:view,shot:{eye:[eye.x,94.42,eye.z],at:[r.x,b.y-1.06,r.z],pan:0,fov:53}}
    }
    const {left,right}=bounds(line,mount)
    const eye=point(line,mount,side===1?right-.28:left+.28)
    const height=raised||1.44
    const p=point(line,s,b.x)
    return {cam:'scene',label:view,shot:{eye:[eye.x,eye.y+height,eye.z],at:[p.x,b.y+.88,p.z],
      pan:0,fov:clamp(233/Math.max(4,mount-s),18,58)}}
  }
  if(view==='drone'){
    const eye=point(line,s-15,station===1046?6:4)
    const p=point(line,s,b.x)
    return {cam:'scene',label:view,shot:{eye:[eye.x,eye.y+19,eye.z],at:[p.x,b.y+.86,p.z],pan:0,fov:42}}
  }
  return {cam:view,label:view}
}
