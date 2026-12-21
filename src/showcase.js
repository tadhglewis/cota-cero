import {openingRun} from './series.js'
import {clockAt} from './pace.js'
import {replayState} from './run.js'
import * as T from 'three'
import {clamp,mix,smooth} from './math.js'
import {point} from './route.js'

const target=new T.Vector3()
export function sceneShot(cam,b,shot={}){
  const {aspect}=cam
  const {x=-.95,y=1.52,z=2.66,aim=1.03,fov=47,roll=0,pan=.317,turn=0}=shot
  const p=point(b.line,b.s,b.x)
  const a=p.angle+turn
  if(shot.eye){
    cam.position.fromArray(shot.eye)
    target.fromArray(shot.at)
  }else{
    cam.position.set(p.x+x*Math.cos(a)-z*Math.sin(a),b.y+y,p.z+x*Math.sin(a)+z*Math.cos(a))
    // In the Gálvez S the wheels follow the curb and the upper body
    // crosses almost a metre of the frame. Track the lean of the jersey.
    const off=(shot.follow||0)*Math.sin(b.lean)
    target.set(p.x+off*Math.cos(a),b.y+aim,p.z+off*Math.sin(a))
  }
  cam.lookAt(target)
  cam.rotateZ(roll)
  const narrow=smooth(1.29,.71,aspect)
  cam.fov=fov*(1+.36*narrow)
  cam.updateProjectionMatrix()
  cam.projectionMatrix.elements[8]-=pan*(1-.38*narrow)
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  return target
}

// Live, slow tracking cameras. Use distances on the leader's actual run
// to hold the takeoffs in frame, including wheel and suspension motion.
const downhill=[
  [10,202.5,211,p=>({x:1.17-.52*p,y:1.61+.32*p,z:2.88+.79*p,pan:.41,roll:.068-.11*p,aim:.94,fov:51})],
  [6.5,31.6,44,p=>({x:.79-.27*p,y:1.62-.11*p,z:2.46+.33*p,roll:-.09+.145*p,aim:.94,fov:57,pan:.41})],
  [6,1558,1558,p=>({eye:[229.741+p,59-p,-116.87],at:[237.576,54.95,-120.736],fov:61,pan:.26,clock:44.9+6*p})],
  [6,1094,1106,p=>({x:2.83-.86*p,y:1.49+.68*p,z:3.75+p,aim:.86,fov:44,roll:-.07,pan:.4})],
  [6,1540,1552,p=>({x:-1.1+.55*p,y:1.68+.56*p,z:2.97+p,aim:.91,fov:52,roll:-.045,pan:.4})]
]
const harbour=[
  [9,202,209,p=>({x:-.82+.54*p,y:1.82+.18*p,z:3.08+.44*p,roll:-.082+.16*p,aim:.81,pan:.41,fov:53})],
  [7,528,537,p=>({x:.64-.31*p,y:1.69-.21*p,z:2.91+.24*p,aim:.82,pan:.41,roll:.062-.12*p,fov:54})],
  [7,730,742,p=>({x:-1.33+.49*p,y:1.56+.54*p,z:2.81+p,aim:.91,pan:.43,fov:53})],
  [6,458,466,p=>({x:-.23,y:1.69,z:2.68,aim:.82,follow:1.02,pan:.32,fov:62,roll:.042-.091*p})],
  [7,916,925,p=>({x:1.22-.33*p,y:1.55+.42*p,z:2.75+p,aim:.88,pan:.38,fov:54,roll:.081})]
]
export function demo(m,t,line=m.line){
  const trailer=line?harbour:downhill
  const duration=trailer.reduce((t,[d])=>t+d,0)
  const {frames}=openingRun(line)
  if(m.screen==='kits'){
    m.shot={x:0,y:1.15,z:3.34,turn:m.orbit??-.82,pan:.37,fov:39,aim:.88}
    const b=replayState(frames,clockAt(frames,line?974:1695))
    return {...b,time:29+Math.sin(t*.85)*.24,lean:0,speed:0,pedal:0,crank:1.19,steer:.075,shift:.16}
  }
  t%=duration
  let i=0
  while(t>=trailer[i][0])t-=trailer[i++][0]
  const [d,a,z,shot]=trailer[i]
  const f=t/d
  m.shot=shot(f)
  const b=replayState(frames,mix(clockAt(frames,a),clockAt(frames,z),f))
  if(m.shot.clock!=null)b.time=m.shot.clock
  return b
}
