import { paint } from './forge.js'
import { shield,revolve } from './plating.js'
import { bearing,numberPlate,rail,stencil,stud,vent,warning } from './parts.js'

const sides=[-1,1]
const canopy=paint(0x102131,.13,.51)
const mirror=paint(0x345061,.15,.7)
const copper=paint(0x98633a,.44,.8)
const front=[0,0,-1]

function lens(f,p,x,y,z,r){
  f.cylinder(p.hole,'z',x,y,z,r,.25,18)
  f.detail=1
  revolve(f,[x,y,z-.08],front,[[r,.008,p.dark],[r,.104,p.steel],[r*.78,.14,p.zinc],[r*.69,.073,p.grease]],20)
  f.cylinder(p.optic,'z',x,y,z-.19,r*.61,.13,24,.65*r)
  f.detail=2
  f.cylinder(p.label,'z',x+r*.18,y+r*.24,z-.26,r*.17,.02)
  f.detail=0
}

function arm(f,p,base,cfg,side,strength=1){
  const tower=f.bones[f.slot], slot=side>0?1:0
  const socket=cfg.mounts[slot]
  bearing(f,p,...base,side,.74*strength)
  f.bind(cfg.links[slot])
  const [x,y,z,k]=socket
  const anchor=[x-side*.82*k,y,z+.14]
  const a=[base[0],base[1]-.34,base[2]+.49]
  const b=[anchor[0],anchor[1]-.16,anchor[2]+.51]
  f.pipe(p.dark,base,anchor,.51*strength,12)
  f.pipe(p.steel,a,b,.248*strength,12)
  const mid=a.map((n,i)=>n*.37+b[i]*.63)
  f.pipe(p.gray,a,mid,.33*strength,12)
  bearing(f,p,...anchor,side,.54*k)
  f.cylinder(p.dark,'x',x-side*.59*k,y,z,.55*k,1.32*k,20)
  f.detail=1
  f.duct(p.rubber,[[a[0],a[1],a[2]+.18],[a[0],a[1]-.5,a[2]+.72],[(a[0]+b[0])*.5,b[1]-.49,b[2]+.74],b],.113*strength)
  f.pipe(p.bronze,[a[0],a[1],a[2]+.34],[b[0],b[1],b[2]+.36],.069)
  f.bind(tower)
}

function stanchion(f,p,x,y,z,k){
  f.plate(p.dark,x,y-.8*k,z,1.25*k,1.68*k,1.56*k,.78,.1)
  f.cylinder(p.slate,'x',x,y,z,.64*k,1.73*k,20)
  for(const s of sides){
    f.plate(p.ivory,x+s*.79*k,y-.48*k,z,.37*k,1.41*k,1.18*k,.86,.14)
    f.cylinder(p.steel,'x',x+s*.956*k,y,z,.376*k,.22*k,16)
    f.cylinder(p.dark,'x',x+s*1.062*k,y,z,.294*k,.11*k,8)
  }
}

function harness(f,p,cfg,x,y,z,width,number=true){
  f.plate(p.slate,x,y,z,width,.83,.24,.965)
  f.box(p.camo,x,y,z+.137,width-.19,.71,.064)
  f.detail=1
  if(number)numberPlate(f,p.label,'z',1,x,y,z+.18,.51,cfg.number)
  else warning(f,p.amber,'z',1,x,y,z+.18,.28,6)
  for(const s of sides)for(const t of sides)stud(f,p,'z',1,x+s*(width*.5-.176),y+t*.23,z+.17,.039)
  f.detail=0
}

// Bastion. A tracked-gun carriage raised on reverse knees. The commander
// looks past a full-width mantlet from a separate rotating observation drum.
function bastion(f,p,cfg,tower){
  cfg.mounts=[[-4.71,1.14,-1.05,1.12],[4.62,1.04,-1.4,.94],[-1.04,4.14,.8,.93],[2.41,4.24,.86,1.1]]
  f.cylinder(p.rubber,'y',0,.44,0,2.32,1.35,32)
  f.cylinder(p.steel,'y',0,.52,0,2.47,.33,32)
  f.loft(p.camo,'y',0,0,0,[[-.12,5.39,4.93],[.63,7.19,5.61],[1.75,7.62,5.91],[2.85,6.41,4.93],[3.37,5.97,4.02,0,-.47]],.26)
  f.loft(p.slate,'z',0,1.45,0,[[-3.96,2.37,1.34],[-3.52,4.44,2.12],[-1.83,6.61,2.7],[2.88,5.32,1.84]])
  for(const s of sides){
    const q=(x,y,z)=>[x*s,y,z]
    const band=s<0?[[s,0,0],1.53,1.96]:null
    shield(f,p,p.ivory,[q(.05,1.84,-4.17),q(2.02,1.66,-3.83),q(3.39,2.06,-2.6),q(2.77,3.32,-1.37),q(.05,3.41,-1.84)],[s*.23,.77,-.56],.224,band)
    shield(f,p,p.gray,[q(.043,.32,-3.31),q(2.34,.35,-3.25),q(3.28,1.12,-2.82),q(1.91,1.61,-3.72),q(.043,1.78,-4.14)],[s*.1,-.46,-1],.16,band)
    shield(f,p,p.ivory,[q(3.4,1.36,-2.3),q(3.98,1.06,.49),q(3.78,1.71,2.11),q(3.08,3.35,1.54),q(2.842,3.4,-1.51)],[s,.3,-.15],.195)
    arm(f,p,q(3.13,1.7,-.12),cfg,s,1.21)
    const m=cfg.mounts[s>0?3:2]
    stanchion(f,p,...m)
    for(let j=0;j<4;j++){
      const z=1.95-j*.87
      f.plate(s===1&&j===2?p.amber:p.ivory,s*3.51,2.79,z,1.62,1.49,1.08,.79,-.49,s*.18)
      f.plate(p.dark,s*3.52,2.77,z+.15,1.66,1.07,1.21,.81,-.34)
      f.detail=2
      for(const d of sides)stud(f,p,'x',s,4.33*s,2.55,z+d*.22,.069)
      f.detail=0
    }
    f.plate(p.gray,s*2.53,1.83,2.48,1.82,2.88,1.76,.72,-.15)
    vent(f,p,2.56*s,1.79,3.31,1.39,1.48,8,true)
    f.plate(p.dark,2.52*s,2.93,3.24,1.64,.34,.46,1.1,.18)
    rail(f,p,2.55*s,.55,3.17,1.17,.28,.224)
    f.duct(copper,[q(1.25,.63,2.59),q(1.61,.26,3.16),q(2.18,.29,3.31),q(2.52,.71,3.04)],.142)
    f.cylinder(p.slate,'z',s*1.02,1.37,-4.04,.235,.64,14)
    lens(f,p,s*1.02,1.37,-4.38,.144)
  }
  f.loft(p.gray,'z',0,1.95,0,[[2.18,3.7,2.67],[3.31,3.08,2.23],[3.52,2.84,1.86]])
  harness(f,p,cfg,0,2.12,3.59,2.32)
  vent(f,p,0,1.32,3.56,2.19,.48,3)
  f.cylinder(p.dark,'y',-2.31,3.58,-.61,1.03,.62,28)
  f.cylinder(p.ivory,'y',-2.31,3.99,-.61,1.02,.44,14,.86)
  f.cylinder(p.slate,'y',-2.31,4.32,-.61,.756,.37,14)
  f.cylinder(p.amber,'y',-2.31,4.41,-.61,.782,.084,14)
  for(let j=0;j<2;j++)f.pipe(p.dark,[3.02+j*.28,3.08,1.69],[3.13+j*.24,5.41-j*.66,2.07],.032,6)
  const sensor=f.joint(tower,-2.31,4.48,-.61,'sensor-gimbal')
  f.plate(p.ivory,0,.18,0,1.66,.66,1.84,.84,.132)
  f.plate(p.hole,0,.043,-.847,1.32,.38,.33)
  f.box(p.optic,0,.052,-1.026,1.102,.098,.04)
  return sensor
}

// Marshal. An armored cab carried between two folding fin radiators.
function marshal(f,p,cfg,tower){
  cfg.mounts=[[-4.18,-.25,-.26,1],[4.18,-.25,-.26,.98],[-3.11,2.91,-1.39,.86],[3.11,2.91,-1.39,.86]]
  f.loft(p.slate,'y',0,0,0,[[-.64,2.58,2.2],[.49,3.17,2.67],[2.58,5.05,3.69],[4.38,3.08,3.56,0,-.69]],.19)
  f.loft(p.ivory,'z',0,0,0,[[-4.67,1.59,1.18,0,1.42],[-4.21,2.33,1.96,0,1.43],[-1.17,3.47,3.07,0,1.81],[1.23,4.06,3.53,0,2.13]])
  f.loft(canopy,'z',0,0,0,[[-4.13,2.036,.51,0,2.5],[-2.14,2.89,2.18,0,3.14],[.448,2.945,2.16,0,3.36]],.108)
  f.loft(p.gray,'z',0,0,0,[[-2.58,2.87,.146,0,4.06],[-1.86,3.21,.48,0,4.25],[.47,3.48,.737,0,4.38],[1.81,2.68,.201,0,4.42]])
  f.pipe(p.slate,[0,2.56,-4.14],[0,4.16,-2.28],.105)
  vent(f,p,0,1.4,-4.66,1.39,.79,5,false,-1)
  for(const s of sides){
    const q=(x,y,z)=>[s*x,y,z]
    f.pipe(p.ivory,q(1.14,2.54,-4.09),q(1.49,4.16,-2.24),.13)
    f.duct(p.steel,[q(.15,2.52,-4.21),q(1.17,2.55,-4.15),q(1.46,2.9,-2.14),q(1.62,3.2,-.25)],.069)
    shield(f,p,p.ivory,[q(1.19,.52,-4.05),q(1.37,2.22,-3.71),q(1.96,2.79,-1.62),q(2.03,1.27,-.18),q(1.66,.16,-2.01)],[s,.08,-.33],.173,[[0,1,0],1.3,1.58])
    f.plate(p.camo,s*2.81,1.8,0,2.31,1.49,2.31,.81,.26)
    arm(f,p,q(2.98,1.59,.047),cfg,s,.967)
    stanchion(f,p,...cfg.mounts[s>0?3:2])
    f.cylinder(p.dark,'x',s*2.01,2.8,1.42,.792,2.29,24)
    // Each bank has a structural perimeter, a pipe manifold and exposed fins.
    f.loft(p.dark,'y',s*3.08,0,1.93,[[.29,1.94,1.68], [1.37,2.73,1.95], [4.93,2.31,1.46,s*1.21,-.83],[5.67,1.67,1.27,s*1.27,-.916]])
    for(const d of sides){
      const a=q(3.12+d*1.25,1,1.93),b=q(4.35+d*1.085,5.64,2.82)
      f.pipe(p.gray,a,b,.209,10)
      f.pipe(copper,[a[0],a[1],a[2]+.68],[b[0],b[1],b[2]+.62],.107)
    }
    f.plate(p.amber,s*4.31,5.47,2.79,2.38,.57,1.75,.81,.14,s*.14)
    f.plate(p.ivory,s*3.14,.78,2.04,3.035,1.09,2.17,.96,.013,s*.128)
    for(let j=0;j<13;j++){
      const v=j/12
      const z=2+v*.9,x=s*(3.29+v*.99),y=1.46+v*3.66
      f.plate(j%4?p.ivory:p.slate,x,y,z-.79,2.41-v*.35,.23,.74,.977,.247,s*.076)
      f.plate(p.gray,x,y,z+.78,2.49-v*.38,.242,.796,.913,-.238,s*.061)
      if(j%2===0)f.box(p.heat,x,y-.14,z+.77,1.69,.064,.074)
    }
    f.pipe(p.steel,q(1.37,.22,1.16),q(3.07,.43,2.15),.168)
    f.duct(p.rubber,[q(1.13,1.44,1.68),q(1.72,1.26,3.19),q(2.04,1.18,3.26),q(2.56,2.04,2.82)],.113)
    harness(f,p,cfg,s*3.13,.88,3.091,2.03,s===1)
    lens(f,p,s*.96,1.85,-4.49,.156)
  }
  f.plate(p.ivory,0,2.34,1.58,3.27,4.41,2.51,.73,-.34)
  for(let j=0;j<5;j++)vent(f,p,0,1.124+j*.69,2.88-j*.116,2.26-j*.072,.614,4,true)
  rail(f,p,0,4.38,2.25,1.95,.32,.23)
  const sensor=f.joint(tower,0,4.68,.71,'sensor-gimbal')
  f.plate(p.dark,0,.16,0,1.27,.42,1.05)
  f.box(p.optic,0,.169,-.535,.849,.093,.05)
  return sensor
}

// Sovereign. A long narrow spine, high cruciform yoke and a folded
// breastplate. Tall blade-shaped capacitors bracket the optical hood.
function sovereign(f,p,cfg,tower){
  cfg.mounts=[[-3.88,-.92,-1.06,1.08],[3.88,-.92,-1.06,1.045],[-4.29,3.01,.58,.93],[4.29,3.01,.58,.92]]
  f.loft(p.dark,'y',0,0,0,[[-.4,2.44,2.34],[.42,2.14,2.21],[2.45,3.37,3.46],[3.67,3.54,2.78]])
  f.plate(p.slate,0,2.64,.17,7.15,1.63,2.91,.851,.093)
  for(let j=0;j<4;j++)f.plate(j===3?p.brass:p.gray,0,.31*j,-1.049,2.33+j*.31,.42,.698,.88,-.195)
  for(const s of sides){
    const q=(x,y,z)=>[s*x,y,z]
    const panel=(m,pts,dir,band)=>shield(f,p,m,pts.map(a=>q(...a)),q(...dir),.177,band)
    const bar=[[s,.21,0],2.36,2.61,p.brass]
    panel(p.camo,[[.032,.35,-1.49],[2.38,1.51,-.9],[3.1,3.45,-.7],[.032,2.98,-2.36]],[.38,0,-1])
    panel(p.ivory,[[.046,1.38,-2.19],[2.11,2.02,-1.77],[3.09,3.427,-1.46],[1.08,3.73,-2.08],[.046,3.23,-2.58]],[.281,-.15,-1],bar)
    panel(p.gray,[[.057,1.32,-2.15],[2.03,1.92,-1.68],[1.66,1.18,-1.41],[.057,.43,-1.67]],[.213,-.58,-1])
    panel(p.brass,[[.043,3.21,-2.73],[1.01,3.693,-2.264],[1.14,3.75,-2.27],[.043,3.43,-2.79]],[.5,0,-1])
    f.plate(p.slate,s*3.05,2.44,0,1.91,2,2.79,.82,.065)
    arm(f,p,q(3.018,2.11,-.09),cfg,s,1.06)
    f.plate(p.gray,s*3.26,.97,-.7,1.54,2.46,1.52,.81,.04,-s*.33)
    for(let j=0;j<3;j++)f.plate(j===0?p.brass:p.ivory,s*(3.17+j*.108),1.91-.62*j,-1.09,1.96,.954,1.13,.793,.263,-s*.181)
    stanchion(f,p,...cfg.mounts[s>0?3:2])
    f.loft(p.ivory,'y',s*2.33,0,1.21,[[.78,1.33,1.76],[3.36,1.57,2.48],[5.53,.89,1.68,s*.48,-.756],[6.29,.42,.82,s*.721,-1.55]])
    panel(p.gray,[[1.49,1.15,2.04],[2.89,1.66,2.52],[3.17,4.92,3.04],[2.49,5.7,3.03],[1.83,3.2,2.45]],[.19,-.21,1],bar)
    panel(p.amber,[[2.04,4.49,1.27],[2.83,4.06,.625],[3.253,6.24,2.21],[2.91,6.38,2.247]],[.1,.5,-1])
    f.duct(p.silver,[q(1.79,1.12,1.72),q(1.41,.41,1.83),q(1.27,.28,1.82),q(.93,.28,1.43)],.107)
    f.detail=1
    for(let j=0;j<8;j++){
      f.plate(p.dark,s*(1.896+j*.067),2.23+j*.316,2.57+j*.061,.991,.157,.441,.94,.18,.069*s)
      f.box(p.heat,s*(1.898+j*.067),2.16+j*.316,2.54+j*.061,.64,.1,.092)
    }
    for(let j=0;j<4;j++)f.pipe(j%2?p.bronze:p.rubber,q(.77+j*.143,.638,1.06),q(1.38+j*.107,3.051,1.64),.105)
    f.detail=0
    // Open lower skirts follow the outside of the rotating waist.
    panel(p.gray,[[1.05,-.11,-.7],[1.78,.92,-.81],[1.86,.76,1.21],[1.92,-1.74,1.7],[1.577,-1.43,-.26]],[1,0,-.07],[[0,1,0],-1.12,-.92])
    bearing(f,p,s*1.62,.31,.04,s,.37)
  }
  f.plate(p.gray,0,2.26,1.64,1.97,3.71,1.24,.8,.19)
  for(let j=0;j<4;j++)vent(f,p,0,1.492+j*.614,2.31+j*.012,1.31,.554,3,true)
  harness(f,p,cfg,0,.81,2.279,1.74)
  f.cylinder(p.rubber,'y',0,3.94,-.33,.972,1.21,20)
  const sensor=f.joint(tower,0,4.532,-.62,'sensor-gimbal')
  f.loft(p.slate,'y',0,0,0,[[-1.07,1.09,1.44,0,.51],[-.25,1.73,2.43],[.67,2.02,2.21],[1.076,1.43,1.41,0,-.37]])
  f.loft(canopy,'z',0,.155,0,[[-1.694,.986,.42],[-1.27,1.81,.63],[-.427,1.943,.66]])
  f.plate(p.ivory,0,.847,-.09,2.38,.69,2.82,.68,.34)
  f.plate(p.brass,0,1.13,-.076,.323,.751,2.82,.871,.44)
  for(const s of sides){
    f.plate(p.gray,s*.81,-.464,-.713,.672,1.227,1.42,.73,-.19,s*.063)
    f.box(p.optic,s*.275,.231,-1.7,.435,.102,.059)
    f.cylinder(p.steel,'x',s*1.038,.024,.114,.502,.381,20)
    f.cylinder(p.brass,'x',s*1.215,.024,.114,.346,.13,10)
    f.pipe(p.amber,[s*1.19,0,.106],[s*1.43,1.153,.594],.079)
  }
  f.plate(p.gray,0,-.424,-1.529,.712,1.13,.59,.56,-.187)
  for(let i=0;i<4;i++)f.box(p.grease,0,-.711+i*.144,-1.851-i*.015,.52-i*.086,.061,.111)
  return sensor
}

// War Ox. Four outboard legs support a low armored recovery tractor with
// twin curved ramming beams, a winch, and a bank of exposed exhausts.
function ox(f,p,cfg,tower){
  cfg.mounts=[[-4.91,1.56,-.7,.99],[4.91,1.56,-.7,.94],[-2.54,3.72,1.63,.926],[2.54,3.72,1.63,.86]]
  f.loft(p.camo,'z',0,0,0,[[-4.407,3.19,1.67,0,.96],[-3.61,4.77,2.54,0,1.39],[-1.36,6.64,3.26,0,1.49],
    [1.43,7.06,3.054,0,1.494],[3.94,4.7,2.57,0,1.46],[4.36,3.69,2.15,0,1.49]],.26)
  f.plate(p.dark,0,1.86,1.861,5.54,2.86,4.2,.76,.075)
  f.loft(p.ivory,'z',0,0,0,[[-5.26,2.67,.48,0,.96],[-4.77,3.13,1.09,0,.79],[-3.42,4.17,1.35,0,.71]])
  f.loft(mirror,'z',0,0,0,[[-4.44,2.54,.51,0,1.96],[-3.68,3.367,1.107,0,2.09],[-1.377,3.22,1.07,0,2.52]])
  f.loft(p.ivory,'z',0,0,0,[[-4.84,3.29,.16,0,2.29],[-3.81,4.11,.38,0,2.71],[-1.76,4.39,.766,0,3.09],[.52,3.68,.348,0,3.42]])
  f.pipe(p.dark,[0,1.55,-4.618],[0,2.4,-4.769],.084)
  f.cylinder(p.dark,'x',0,.798,-5.19,.445,1.84,20)
  f.detail=1
  for(let i=-5;i<=5;i++)f.cylinder(p.steel,'x',i*.112,.803,-5.218,.372,.092,16)
  f.detail=0
  for(const s of sides){
    const q=(x,y,z)=>[x*s,y,z]
    arm(f,p,q(3.06,1.44,-.23),cfg,s,1.17)
    stanchion(f,p,...cfg.mounts[s>0?3:2])
    f.plate(p.gray,s*3.04,2.137,.178,2.04,2.126,3.31,.91,.61,s*.12)
    shield(f,p,p.ivory,[q(1.53,2.67,-3.97),q(2.48,2.54,-3.38),q(4.04,3.031,-1.42),q(3.85,3.48,1.88),q(1.54,3.597,-.096)],
      [s*.21,1,-.25],.214,[[s,0,-.09],2.58,2.919])
    shield(f,p,p.gray,[q(1.43,1.46,-4.39),q(2.52,.34,-3.49),q(3.23,.49,-1.67),q(3.69,2.83,-1.47),q(1.788,2.47,-3.86)],[s,.19,-.36],.122)
    f.plate(p.amber,s*1.23,.883,-4.98,.625,1.28,.89,.77,.144,-s*.085)
    bearing(f,p,s*.866,.712,-5.196,s,.481)
    for(let i=0;i<3;i++)f.pipe(p.slate,q(.43+i*.421,1.31,-4.48),q(.47+i*.42,2.326,-4.6),.046)
    // A hooked forged horn is bolted to the outside of each cheek.
    const horn=(m,rows)=>f.loft(m,'x',0,0,0,(s<0?rows.slice().reverse():rows).map(
      ([x,y,z,h,d])=>[s*x,d,h,-z,y]),.269)
    horn(p.dark,[[1.62,1.76,-3.86,1.67,1.76],[2.72,1.92,-4.12,1.47,1.54],[3.01,2.04,-4.37,1.06,1.25]])
    horn(p.brass,[[2.56,1.92,-4.19,1.31,1.48],[3.37,2.11,-4.68,.786,1.14],[3.94,2.61,-4.967,.48,.79],[4.39,3.55,-5.027,.12,.25]])
    horn(p.steel,[[2.61,1.91,-4.12,1.41,1.56],[2.85,1.97,-4.33,1.32,1.51]])
    lens(f,p,s*2.12,1.83,-4.791,.266)
    f.detail=1
    for(let i=0;i<4;i++){
      const x=1.5+i*.527,y=3.49+i*.229,z=3.72-i*.369
      f.duct(p.rubber,[q(1.07,1.43,3.04),q(x,1.614,z+.47),q(x,2.64,z+.406),q(x+.241,y-.36,z+.647)],.259,12)
      const dir=[s*.384,.767,.461]
      revolve(f,q(x+.241,y-.36,z+.647),dir,[[.26,-.076,p.dark],[.36,.021,p.bronze],[.353,.46,p.steel],[.319,.699,p.dark],[.249,.695,p.bronze],[.234,.251,p.hole],[.015,.251,p.heat]],20)
    }
    f.detail=0
    f.plate(p.gray,s*1.579,1.586,4.243,1.402,2.371,1.21,.838,-.144)
    vent(f,p,1.557*s,1.811,4.727,.953,1.19,7,true)
    rail(f,p,s*1.573,.794,4.61,.921,0,.47)
    for(let j=0;j<5;j++)f.plate(j===4?p.amber:p.ivory,s*3.14,.66+j*.393,2.38,1.118,.44,1.76,.92,-.248,-s*.168)
    f.detail=2
    stencil(f,p,'z',1,s*1.613,2.571,4.685,.56)
    f.detail=0
  }
  f.plate(p.ivory,0,1.684,4.463,1.929,1.937,1.164,.88,-.31)
  harness(f,p,cfg,0,1.077,4.98,1.674)
  vent(f,p,0,1.976,4.843,1.26,.76,5)
  f.plate(p.slate,0,3.38,1.511,2.49,.72,3.71,.85)
  for(let j=0;j<7;j++)f.plate(p.steel,0,3.77,.877+j*.338,1.81,.24,.264,.91,-.147)
  const sensor=f.joint(tower,0,3.531,-1.16,'sensor-gimbal')
  f.plate(p.dark,0,.11,0,1.73,.56,1.59,.77,.124)
  for(const s of sides)lens(f,p,s*.384,.135,-.785,.176)
  return sensor
}

export function heavy(f,p,cfg,tower){
  f.bind(tower)
  if(cfg.index===10)return bastion(f,p,cfg,tower)
  if(cfg.index===11)return marshal(f,p,cfg,tower)
  if(cfg.index===13)return sovereign(f,p,cfg,tower)
  return ox(f,p,cfg,tower)
}
