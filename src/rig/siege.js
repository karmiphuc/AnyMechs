import { bolt, chevron, numberPlate, rail, stencil, vent, warning } from './parts.js'
import { add, between, cross, fastener, shield, revolve, unit } from './plating.js'

const sides = [-1, 1]

// Place the seam, hinges and recessed panel on one local plane so a handle
// stands proud of its backing even on sloping armor.
export function servicePanel(f,p,center,normal,w,h,grille=false) {
  const old=f.detail
  const n=unit(normal)
  const u=unit(cross(Math.abs(n[1])>.96?[0,0,-1]:[0,1,0],n)), v=cross(n,u)
  const at=(x,y,z)=>add(add(add(center,u,x),v,y),n,z)
  const rim=(z,width,height)=>{
    const a=width*.5,b=height*.5,c=Math.min(a,b)*.19
    return [[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]].map(([x,y])=>at(x,y,z))
  }
  const pad=(m,x,y,z,a,b)=>f.face(m,[at(x-a,y-b,z),at(x+a,y-b,z),at(x+a,y+b,z),at(x-a,y+b,z)])
  f.detail=1
  const frame=rim(.077,w,h), lip=rim(.095,w-.047,h-.047)
  const throat=rim(.095,w-.123,h-.123), back=rim(.021,w-.157,h-.157)
  f.connect(p.camo,rim(-.143,w,h),frame)
  f.connect(p.gray,frame,lip,true)
  f.connect(p.slate,lip,throat)
  f.connect(p.dark,throat,back)
  f.face(p.hole,back)
  if(grille){
    const count=Math.max(3,Math.floor((h-.142)/.087))
    const a=w*.5-.091, pitch=(h-.164)/count
    for(let i=0;i<count;i++){
      const y=(i-count*.5+.5)*pitch, l=y-pitch*.41, t=y+pitch*.31
      f.face(p.slate,[at(-a,l,.092),at(a,l,.092),at(a,t,.043),at(-a,t,.043)])
      pad(p.steel,0,l,.092,a,.006)
    }
    for(let i=1;i<Math.ceil(w/.44);i++){
      const x=w*(i/Math.ceil(w/.44)-.5)
      f.pipe(p.dark,at(x,-h*.5+.062,.084),at(x,h*.5-.062,.084),.021,5)
    }
  }else{
    const cap=rim(.069,w-.192,h-.192)
    f.connect(p.dark,rim(.023,w-.161,h-.161),cap)
    f.face(p.gray,cap)
    const x=.5*w-.141
    for(const sign of sides){
      const y=sign*h*.246
      f.pipe(p.slate,at(-x,y-.062,.082),at(-x,y+.062,.082),.036,7)
      pad(p.slate,x,y,.079,.043,.046)
      f.pipe(p.steel,at(x,y,.08),at(x,y,.119),.022,6)
    }
    f.detail=2
    const grab=.5*w-.211
    f.duct(p.steel,[at(grab,-.101,.065),at(grab,-.092,.144),at(grab,.093,.144),at(grab,.101,.065)],.017,6)
    pad(p.slate,-.062,h*.167,.074,.092,.048)
    pad(p.brass,-.061,h*.167+.019,.076,.069,.009)
    for(let i=0;i<3;i++)pad(p.zinc,-.071,h*.167-.003-.013*i,.076,.059-.009*i,.002)
  }
  f.detail=2
  for(const s of sides)for(const t of sides)fastener(f,p,at(s*(w*.5-.133),t*(h*.5-.043),.096),n,.017)
  f.detail=old
}

export function steps(f,p,x,y,z,count,width=.4) {
  const old=f.detail
  f.detail=2
  for(let j=0;j<count;j++){
    const h=y+j*.313
    rail(f,p,x,h,z,width,0,.143,.019)
    f.pipe(p.slate,[x-width*.37,h,z+.143],[x+width*.37,h,z+.143],.024,6)
  }
  f.detail=old
}

function thimble(f,p,a,b,r) {
  const old=f.detail
  f.detail=1
  f.pipe(p.dark,a,b,r,12)
  f.pipe(p.steel,between(a,b,.17),between(a,b,.33),r*1.062,12)
  f.detail=2
  f.pipe(p.slate,between(a,b,.576),between(a,b,.957),r*1.086,6)
  f.detail=old
}

function liftingEye(f,p,x,y,z,s) {
  const old=f.detail
  f.detail=1
  f.loft(p.slate,'y',x,y,z,[[-.218,.273,.436],[.047,.187,.354],[.142,.142,.229]],.26)
  f.detail=2
  revolve(f,[x,y+.093,z],[s,0,0],[[.131,-.087],[.125,.106,p.steel],[.072,.11,p.slate],[.071,-.056,p.dark]],12)
  f.cylinder(p.hole,'x',x+s*.088,y+.093,z,.069,.009,12)
  f.detail=old
}

// Port and starboard plates share a cutting pattern, including the bent paint stripe.
function panel(f, p, s, m, points, normal, stripe, depth = .139) {
  const band = stripe && [[s, 0, 0], ...stripe]
  shield(f, p, m, points.map(([x,y,z]) => [s*x,y,z]), [s*normal[0],normal[1],normal[2]], depth, band)
}

function ram(f, p, a, b, r) {
  const at = t => a.map((v,i) => v + (b[i]-v)*t)
  f.pipe(p.silver, a, b, r*.65)
  f.pipe(p.slate, a, at(.57), r)
  f.pipe(p.steel, at(.51), at(.6), r*1.12)
  f.pipe(p.amber, at(.45), at(.5), r*1.015)
  f.pipe(p.dark, at(.91), b, r*1.06)
}

function badge(f, p, cfg, x, y, z, size) {
  const old = f.detail
  f.detail = 1
  f.loft(p.camo, 'z', x, y, z, [[-.215,2.16*size,1.32*size],[.06,2.06*size,1.29*size]],.11)
  f.loft(p.slate,'z',x,y,z,[[.054,size*1.963,size*.987],[.099,size*1.882,size*.944]],.09)
  f.box(p.amber,x-size*.79,y,z+.102,size*.137,size*.877,.011)
  numberPlate(f,p.stripe,'z',1,x-size*.209,y,z+.107,size*.531,cfg.number)
  f.detail = 2
  stencil(f,p,'z',1,x+size*.532,y,z+.11,.551*size)
  for(const s of sides)for(const t of sides)bolt(f,p.zinc,'z',1,x+t*size*.843,y+s*.333*size,z+.109,.021)
  f.detail = old
}

function grip(f,p,x,y,z,w) {
  const old=f.detail
  f.detail=1
  f.box(p.dark,x,y,z,w+.136,.243,.21)
  warning(f,p.amber,'z',1,x,y,z+.11,.128,Math.floor(w/.119))
  f.detail=2
  for(const s of sides)rail(f,p,x+s*w*.228,y-.099,z,w*.371,0,.207,.028)
  f.detail=old
}

function array(f,p,x,y,z,h,lean=0) {
  const old=f.detail
  f.cylinder(p.dark,'y',x,y+.124,z,.138,.442,8)
  f.pipe(p.slate,[x,y,z],[x+lean,y+h,z+.24],.049,6)
  f.detail=1
  f.pipe(p.steel,[x,y,z],[x+lean*.35,y+h*.35,z+.084],.078,8)
  f.cylinder(p.marker,'y',x+lean,y+h,z+.24,.061,.12,8)
  f.detail=old
}

// Shared elevation spindle. Each hull has its own suspension or outriggers.
function trunnions(f,p,cfg,lower,upper) {
  const tower=f.bones[f.slot]
  cfg.mounts=[]
  for(const [width,y,z,scale] of [lower,upper]) for(const s of sides) {
    const x=s*width
    cfg.mounts.push([x,y,z,scale])
    if (cfg.mounts.length<=2) f.bind(cfg.links[cfg.mounts.length-1])
    f.detail=0
    f.cylinder(p.dark,'x',x,y,z,.638*scale,2.32*scale,10)
    f.detail=1
    for(const a of sides) {
      const rim=x+a*1.161*scale
      f.cylinder(p.steel,'x',rim,y,z,.557*scale,.18,14)
      f.cylinder(p.slate,'x',rim+a*.131,y,z,.45*scale,.173,12)
      f.detail=2
      f.cylinder(p.dark,'x',rim+a*.235,y,z,.277*scale,.064,12)
      f.cylinder(p.bronze,'x',rim+a*.281,y,z,.131*scale,.086,6)
      for(let i=0;i<8;i++){
        const t=i*Math.PI/4
        bolt(f,p.zinc,'x',a,rim+a*.223,y+Math.cos(t)*.362*scale,z+Math.sin(t)*.362*scale,.042)
      }
      f.detail=1
    }
    f.bind(tower)
  }
  f.detail=0
}

function slit(f,p,x,y,z,w,h,n) {
  const old=f.detail
  f.loft(p.dark,'z',x,y,z,[[-.14,w,h], [.25,w*1.16,h*1.2]],.18)
  f.box(p.glass,x,y,z-.15,w*.927,h*.716,.054)
  for(let i=0;i<n;i++){
    const dx=w*.874/n
    const xx=x+(i-n*.5+.5)*dx
    f.box(p.optic,xx,y,z-.182,dx*.826,.303*h,.042)
    f.detail=2
    f.box(p.silver,xx,y+h*.291,z-.191,dx*.737,.04*h,.04)
    if(i>0)f.box(p.steel,xx-dx*.5,y,z-.19,.051,h*.91,.113)
    f.detail=old
  }
}

function lens(f,p,x,y,z,r) {
  const old=f.detail
  f.cylinder(p.dark,'z',x,y,z,r,.429,12)
  f.cylinder(p.optic,'z',x,y,z-.239,r*.603,.058,12)
  f.detail=1
  revolve(f,[x,y,z],[0,0,-1],[[r,0],[r*1.06,.265,p.steel],[r*.757,.332,p.slate],[r*.67,.236,p.rubber]],16)
  f.detail=2
  f.cylinder(p.glass,'z',x,y,z-.272,r*.404,.019,14)
  f.cylinder(p.optic,'z',x-r*.134,y+r*.181,z-.29,r*.131,.041,10)
  f.detail=old
}

// The main guns pivot inboard of the armored sponsons. Keep the opening
// clear across the entire elevation range, even for a short weapon.
function sponson(f,p,s){
  const x=s*7.19
  f.detail=0
  f.loft(p.camo,'z',x,0,0,[
    [-3.089,.384,.67,-s*.111,.692],[-2.271,.858,1.865,-s*.053,.734],
    [-.461,1.104,2.692,0,.826],[1.701,1.153,2.277,-s*.043,.711],
    [3.072,.911,1.568,-s*.357,.829]
  ],.204)
  f.loft(p.slate,'z',s*5.218,0,0,[
    [1.581,4.522,1.392,0,.88],[2.412,4.77,1.847,s*.12,1.033],[3.379,3.22,1.185,0,1.08]
  ])
  f.loft(p.gray,'z',x,0,0,[
    [-2.59,.906,.676,-s*.052,1.34],[-1.531,1.276,.837,-s*.021,1.704],
    [.021,1.627,1.124,-s*.25,1.983],[1.672,1.763,1.046,-s*.536,1.793],
    [2.88,2.184,.832,-s*.642,1.52]
  ])
  panel(f,p,s,p.ivory,[[7.858,.643,-1.932],[7.858,1.295,-1.77],[7.858,2.123,-.326],
    [7.858,1.855,1.606],[7.858,.611,2.029],[7.858,-.011,1.123],[7.858,-.088,-.749]],[1,0,0])
  panel(f,p,s,p.gray,[[6.493,2.498,-.418],[6.746,1.812,-2.204],[7.554,1.67,-2.448],
    [7.859,2.237,-.356],[7.594,2.271,1.598],[5.73,2.847,1.633]], [.311,.95,-.147],[7.15,7.429])
  f.cylinder(p.dark,'x',s*6.517,.664,.521,.824,1.336,28)
  f.cylinder(p.slate,'x',s*7.964,.664,.521,.714,.273,28)
  f.detail=1
  revolve(f,[s*8.049,.664,.521],[s,0,0],[
    [.72,0],[.698,.127,p.camo],[.582,.163,p.steel],[.569,.171,p.dark],
    [.507,.171,p.steel],[.464,.148,p.grease],[.418,.089,p.slate],[.169,.111,p.gray]
  ],28)
  servicePanel(f,p,[s*7.901,.891,-.973],[s,0,0],.996,.691,true)
  for(const k of sides){
    const y=.691+k*.841
    ram(f,p,[s*4.481,y+.368,3.031],[s*6.812,y,2.919],.143)
  }
  f.plate(p.ivory,s*7.148,.768,-2.91,.694,1.266,.483,.846,-.264)
  f.box(p.dark,s*7.143,.579,-3.253,.568,.287,.092)
  f.box(p.optic,s*7.143,.591,-3.305,.422,.071,.046)
  f.detail=2
  for(let k=0;k<10;k++){
    const a=k*Math.PI*.2
    bolt(f,p.zinc,'x',s,s*8.219,.664+Math.sin(a)*.636,.521+Math.cos(a)*.636,.049)
  }
  for(const k of sides)liftingEye(f,p,s*7.143,2.487,.341+k*.668,s)
  f.detail=0
}

// Dreadnought. A sloping continuous mantle leads into two split uptake towers.
function dreadnought(f,p,cfg,tower) {
  trunnions(f,p,cfg,[5.13,.664,.521,1.074],[4.27,3.84,-.38,1.015])
  f.loft(p.camo,'y',0,0,0,[[-.72,3.45,3], [.79,5.91,5.198], [2.19,6.244,5.55], [3.56,4.98,4.86]],.267)
  f.loft(p.gray,'z',0,0,0,[[-3.645,.84,.74,0,1.82],[-2.176,3.799,2.61,0,1.43],[1.06,4.877,3.283,0,1.416]],.22)
  f.plate(p.ivory,0,3.369,-1.11,4.51,.754,4.518,.717,.606)
  f.loft(p.dark,'z',0,0,0,[[2.24,3.471,3.114,0,1.609],[3.24,2.897,2.46,0,1.844]],.174)
  vent(f,p,0,2.266,3.249,2.538,1.085,6,true)
  badge(f,p,cfg,0,1.154,3.275,.732)
  grip(f,p,0,.457,3.074,1.91)
  f.loft(p.gray,'z',0,3,0,[[-3.561,2.486,.249],[-3.071,3.39,.457],[.701,3.41,.916]])
  for(const s of sides) {
    f.bind(cfg.links[s>0?1:0])
    sponson(f,p,s)
    f.loft(p.slate,'y',s*4.35,0,-.452,[[-.162,1.509,1.73,s*.498,.477],[1.747,1.779,2.814],[2.343,1.713,2.541,-s*.38]],.266)
    f.bind(tower)
    f.cylinder(p.dark,'x',s*4.657,1.955,-.46,.815,1.795,12)
    f.loft(p.gray,'z',s*3.18,0,0,[
      [-2.277,1.163,.672,-s*.527,1.787],[-1.315,3.888,1.627,0,1.928],
      [1.077,4.389,2.166,0,1.943],[2.556,2.52,1.318,-s*.244,2.051],
    ],.233)
    f.plate(p.dark,s*4.21,3.071,-.276,1.09,1.36,1.572,.86,0,s*.06)
    panel(f,p,s,p.ivory,[[.066,1.435,-3.87],[1.43,.041,-2.98],[2.647,.838,-2.524],[1.201,2.567,-3.462],[.05,2.19,-3.923]], [0,0,-1],[.54,.98])
    panel(f,p,s,p.gray,[[1.381,2.696,-3.21],[2.239,.513,-2.687],[5.223,1.63,-1.594],[4.361,2.382,-1.88],[2.442,3.558,-2.336]],[0,0,-1],[2.02,2.393,p.stripe])
    panel(f,p,s,p.ivory,[[1.959,3.66,-2.217],[4.886,2.572,-1.728],[5.913,2.212,.145],[5.45,2.793,1.428],[2.009,3.883,1.242]],[0,1,0],[3.032,3.657])
    panel(f,p,s,p.edge,[[2.069,3.764,1.344],[5.413,2.654,1.471],[4.909,2.256,2.619],[2.178,3.062,2.961]],[0,.4,1],[3.031,3.647])
    panel(f,p,s,p.ivory,[[2.066,2.96,2.915],[4.78,2.15,2.633],[4.449,.999,2.413],[2.928,.71,2.669],[1.892,1.13,3.094]],[0,0,1],[3.062,3.668])
    // Each flue has its own thermal liner and transverse rain vanes.
    const x=s*1.592
    f.loft(p.dark,'y',x,0,1.658,[[.212,1.654,2.168],[1.838,1.796,2.519],[3.68,1.534,2.142],[5.289,1.381,1.69,s*.197,-.269]],.128)
    f.loft(p.gray,'y',x,0,1.692,[[2.69,1.94,2.652],[4.476,1.879,2.517,s*.159,-.13],[4.778,1.664,2.174,s*.18,-.144]],.132)
    f.plate(p.slate,s*1.78,5.169,1.956,1.611,.237,1.937,1.042)
    f.box(p.hole,s*1.789,5.304,1.934,1.212,.033,1.529)
    f.box(p.slate,s*1.793,4.569,2.975,1.181,.193,.126)
    vent(f,p,s*1.731,3.782,3.023,1.291,1.209,6,true)
    f.detail=1
    // A dual-wall flue, with a throat below the rain deflectors.
    servicePanel(f,p,[s*2.69,4.008,1.873],[s,-.074,0],1.126,.689,true)
    servicePanel(f,p,[s*.786,4.044,1.872],[-s,.093,0],1.047,.769)
    for(let j=0;j<9;j++){
      const z=1.239+.169*j
      f.loft(p.dark,'y',s*1.783,5.346,z,[[-.059,1.193,.044],[.063,1.158,.029,0,.081]],0)
    }
    f.box(p.steel,s*.561,2.227,3.421,.073,1.082,.082)
    f.duct(p.steel,[[s*2.478,4.342,2.847],[s*2.632,4.532,2.474],[s*2.718,4.583,1.241],[s*2.317,4.543,.842]],.031,6)
    for(const t of sides) {
      f.box(p.slate,s*1.783+t*.611,5.352,1.9,.058,.178,1.591)
      f.box(p.slate,s*1.731+t*.299,3.782,3.206,.056,1.201,.103)
      liftingEye(f,p,s*1.79,5.267,1.903+t*.79,s)
    }
    for(let j=0;j<3;j++)f.box(p.dark,x+s*.13,3.929+j*.209,.579,1.19,.111,.25)
    for(const a of sides) f.pipe(p.steel,[x+a*.784,3.051,2.935],[x+a*.784+s*.159,4.506,2.969],.079)
    f.duct(p.slate,[[s*1.629,2.826,2.87],[s*1.772,1.646,3.39],[s*2.408,.613,3.17],[s*3.642,.777,2.294],[s*3.843,1.692,1.831]],.143)
    thimble(f,p,[s*1.641,2.736,2.909],[s*1.705,2.226,3.134],.183)
    thimble(f,p,[s*1.923,1.401,3.337],[s*2.161,1.017,3.256],.158)
    f.duct(p.dark,[[s*1.518,2.347,2.831],[s*1.513,1.713,3.289],[s*1.64,1.147,3.539],[s*2.366,.431,3.284],[s*3.621,.571,2.061]],.064,8)
    f.bind(cfg.links[s>0?1:0])
    f.detail=1
    ram(f,p,[s*2.541,.859,2.511],[s*4.99,.254,.208],.221)
    f.bind(tower)
    f.detail=1
    f.box(p.slate,s*2.26,2.17,3.019,.728,.465,.239)
    f.box(p.dark,s*2.26,2.279,3.118,.63,.21,.152)
    f.box(p.marker,s*2.26,2.224,3.199,.389,.059,.038)
    servicePanel(f,p,[s*4.061,1.733,2.809],[s*.171,-.173,1],.737,.916)
    servicePanel(f,p,[s*3.135,2.147,-2.361],[s*.361,.262,-1],1.176,.769,true)
    servicePanel(f,p,[s*4.101,2.959,2.117],[s*.32,1,.469],.883,.748)
    servicePanel(f,p,[s*5.504,1.914,.818],[s,-.142,.073],1.338,.798,true)
    steps(f,p,s*2.947,1.103,2.941,5,.352)
    f.detail=2
    warning(f,p.amber,'z',1,s*1.795,4.595,3.043,.081,11)
    stencil(f,p,'z',1,s*2.26,2.07,3.152,.386)
    rail(f,p,s*1.732,4.52,3.012,.87,0,.288,.039)
    f.detail=0
  }
  array(f,p,-2.47,3.432,1.817,1.673,-.456)
  const sensor=f.joint(tower,0,2.601,-3.316,'sensor-gimbal')
  slit(f,p,0,0,0,2.384,.519,5)
  return sensor
}


// Monolith. The command island carries one counterbalanced transverse gun beam.
function monolith(f,p,cfg,tower) {
  trunnions(f,p,cfg,[6.249,2.416,-.741,1.163],[3.456,.281,-1.692,.933])
  f.loft(p.slate,'y',0,0,0,[[-.69,3.291,2.612],[.38,4.394,4.82],[2.944,3.568,4.45],[4.686,2.793,3.154,0,-.243]],.244)
  f.loft(p.gray,'z',0,0,0,[[-3.542,1.524,1.251,0,1.242],[-2.299,3.62,2.374,0,1.387],[.338,4.47,3.321,0,1.484]],.239)
  f.plate(p.camo,0,2.821,-.363,4.379,.537,4.975,.764,.324)
  f.plate(p.ivory,0,3.609,-.247,3.932,1.29,4.339,.689,.806)
  f.plate(p.dark,0,4.352,.192,3.11,.514,3.221)
  f.plate(p.gray,0,4.918,.095,4.331,.886,3.712,.89,.17)
  f.plate(p.slate,0,5.34,.114,3.795,.16,3.439)
  slit(f,p,0,4.861,-1.782,2.562,.541,6)
  slit(f,p,0,2.176,-3.217,1.662,.541,3)
  vent(f,p,0,1.352,-3.573,1.065,.664,4,false,-1)
  f.plate(p.gray,0,2.22,2.182,3.624,3.214,1.572,.8,.119)
  f.cylinder(p.dark,'z',0,2.474,2.87,1.218,.729,14)
  f.cylinder(p.hole,'z',0,2.474,3.252,1.031,.041,14)
  badge(f,p,cfg,0,.944,2.998,.49)
  grip(f,p,0,.467,2.877,1.465)
  f.detail=1
  revolve(f,[0,2.474,3.174],[0,0,1],[[1.22,0],[1.274,.217,p.steel],[1.138,.324,p.gray],[.967,.324,p.steel],[.819,.126,p.dark],[.744,.098,p.heat]],28)
  for(let i=0;i<14;i++){
    const a=Math.PI*i/7,pt=(r,t,d)=>[Math.cos(t)*r,2.474+Math.sin(t)*r,3.306+d]
    f.face(p.slate,[pt(.24,a,.071),pt(.916,a+.283,.097),pt(.916,a+.66,0),pt(.24,a+.366,0)])
  }
  f.cylinder(p.steel,'z',0,2.474,3.387,.308,.211,12,.17)
  // Fixed fan cage suspended from the four engine bearers.
  for(let j=0;j<8;j++) {
    const a=j*Math.PI/4
    f.pipe(p.slate,[.153*Math.cos(a),2.474+.153*Math.sin(a),3.547],
      [1.084*Math.cos(a),2.474+1.084*Math.sin(a),3.49],.033,6)
  }
  f.cylinder(p.dark,'z',0,2.474,3.526,.19,.112,12,.167)
  vent(f,p,0,4.914,1.962,2.329,.591,4)
  f.detail=2
  for(const r of [.416,.653,.858]) {
    revolve(f,[0,2.474,3.502],[0,0,1],[[r+.016,0],[r+.012,.028,p.steel],[r-.012,.029,p.slate],[r-.016,0,p.dark]],24)
  }
  for(let j=0;j<24;j++){
    const a=j*Math.PI/12
    bolt(f,p.zinc,'z',1,1.063*Math.cos(a),2.474+1.063*Math.sin(a),3.506,.027)
  }
  servicePanel(f,p,[0,5.429,1.054],[0,1,0],1.41,.846)
  f.detail=0
  for(const s of sides) {
    f.loft(p.gray,'y',s*3.71,0,.011,[[.994,5.016,1.608],[1.796,5.54,2.021],[2.456,4.139,1.637,-s*.367]],.165)
    f.plate(p.camo,s*5.032,2.351,-.394,1.498,1.815,2.224,.81,.329,s*.124)
    f.cylinder(p.dark,'x',s*5.252,2.416,-.741,.838,.679,12)
    f.cylinder(p.dark,'x',s*2.349,.281,-1.692,.814,1.224,12)
    f.loft(p.gray,'y',s*2.36,0,-.87,[[-.34,1.166,2.14],[.531,1.54,2.826],[1.699,1.259,2.234]],.26)
    panel(f,p,s,p.ivory,[[1.484,2.472,-1.684],[2.015,1.148,-1.718],[5.128,1.157,-1.118],[4.839,2.635,-1.31]], [0,0,-1],[3.923,4.639])
    panel(f,p,s,p.ivory,[[1.663,2.862,1.707],[1.937,1.321,1.69],[4.988,1.161,1.071],[5.265,2.559,.946]], [0,0,1],[3.971,4.634])
    panel(f,p,s,p.edge,[[.116,4.264,-1.217],[.043,3.218,-2.538],[1.729,3.034,-2.123],[1.467,4.271,-1.082]], [0,1,-1],[.391,.701])
    f.plate(p.gray,s*1.812,3.582,1.221,.53,2.485,1.213,.682,.589,-s*.417)
    f.detail=1
    ram(f,p,[s*1.391,3.743,.944],[s*4.838,2.012,.68],.214)
    ram(f,p,[s*1.945,.067,.951],[s*4.541,1.49,.721],.156)
    f.duct(p.rubber,[[s*2.241,1.617,1.674],[s*2.813,.923,1.76],[s*3.493,.683,1.658],[s*4.947,1.366,1.331],[s*5.308,1.926,.231]],.132)
    thimble(f,p,[s*2.364,1.468,1.691],[s*2.606,1.171,1.732],.151)
    thimble(f,p,[s*4.327,1.075,1.471],[s*4.74,1.269,1.379],.141)
    f.duct(p.steel,[[s*2.326,1.309,1.61],[s*2.835,.722,1.783],[s*3.473,.49,1.657],[s*4.912,1.127,1.296],[s*5.327,1.798,.156]],.047,6)
    servicePanel(f,p,[s*3.281,2.101,1.575],[s*.224,-.041,1],1.104,.836,s>0)
    servicePanel(f,p,[s*1.999,4.903,.058],[s,.237,0],1.581,.512,true)
    servicePanel(f,p,[s*1.697,1.874,2.245],[s,.118,0],.744,1.471)
    steps(f,p,s*1.272,1.199,2.919,3,.278)
    liftingEye(f,p,s*4.637,3.234,.056,s)
    f.box(p.dark,s*2.221,3.145,1.762,.465,1.838,.448)
    f.cylinder(p.steel,'y',s*2.221,3.242,2.026,.114,1.094,12)
    f.box(p.marker,s*2.221,3.855,2.038,.124,.068,.154)
    f.detail=2
    f.box(p.dark,s*.62,4.911,2.142,.061,.604,.083)
    f.duct(p.slate,[[s*1.476,5.354,-.319],[s*1.476,5.554,-.319],[s*1.476,5.554,.893],[s*1.476,5.304,.893]],.027,6)
    f.duct(p.steel,[[s*1.451,2.149,2.894],[s*1.451,3.239,3.083],[s*1.391,3.762,3.109],[s*1.331,3.796,2.601]],.031,6)
    rail(f,p,s*.77,4.412,1.693,1.272,0,.614)
    rail(f,p,s*1.793,3.081,2.481,0,1.451,.297)
    for(let j=0;j<3;j++)f.box(p.slate,s*2.247,2.92+j*.267,2.083,.402,.058,.16)
    f.detail=0
  }
  array(f,p,1.326,5.279,.313,1.103,.16)
  array(f,p,-1.187,5.288,.854,.791,-.119)
  const sensor=f.joint(tower,0,5.762,-.331,'sensor-gimbal')
  f.cylinder(p.dark,'y',0,-.32,0,.301,.621,12)
  f.plate(p.gray,0,0,0,2.249,.643,.768,.79,.025)
  lens(f,p,.618,0,-.401,.201)
  slit(f,p,-.326,0,-.297,1.06,.33,2)
  return sensor
}


// Citadel. Broad octagonal casemate, inset cupola, external banks of applique armor.
function citadel(f,p,cfg,tower) {
  trunnions(f,p,cfg,[6.014,1.833,-2.474,1.134],[1.762,4.447,-3.341,.964])
  f.loft(p.camo,'y',0,0,0,[[-.683,6.831,8.16],[.71,10.232,10.421],[1.271,10.633,10.621],[2.496,7.441,7.91]],.281)
  f.loft(p.ivory,'y',0,0,0,[[.751,10.541,10.849],[1.216,10.786,11.082],[1.536,10.237,10.546]],.278)
  f.cylinder(p.dark,'y',0,2.408,.207,3.551,.544,16)
  f.cylinder(p.steel,'y',0,2.698,.207,3.492,.182,16)
  f.loft(p.gray,'y',0,0,.19,[[2.686,7.227,6.495],[2.901,7.812,6.869],[3.47,6.086,5.455]],.293)
  f.plate(p.ivory,0,3.727,1.733,4.303,1.303,2.965,.737,.178,0,.268)
  f.cylinder(p.slate,'y',0,4.396,1.945,1.01,.223,14)
  f.cylinder(p.gray,'y',0,4.563,1.945,.927,.172,14,.786)
  f.plate(p.dark,0,1.912,-4.182,3.321,1.283,2.002,.744,.415)
  f.plate(p.ivory,0,2.687,-3.989,3.116,.332,1.831,.814,.263)
  f.plate(p.gray,0,1.738,4.103,5.072,2.053,2.284,.964,.14)
  vent(f,p,0,1.851,5.404,4.989,1.208,6,true)
  badge(f,p,cfg,0,3.863,3.213,.688)
  grip(f,p,0,.814,5.55,2.479)
  for(const s of sides){
    f.cylinder(p.dark,'x',s*4.823,1.833,-2.474,.937,1.431,12)
    f.plate(p.slate,s*1.762,3.669,-2.461,1.233,1.593,2.789,.72,-.837)
    f.loft(p.camo,'z',s*4.976,.661,0,[[-1.231,1.603,1.154],[-.388,2.16,2.274],[2.982,2.087,2.383],[4.639,1.228,1.51,-s*1.421]],.249)
    f.loft(p.ivory,'z',s*3.324,0,0,[[3.329,2.794,2.451,0,1.116],[4.371,2.516,1.98,-s*.162,1.229],[5.179,1.675,1.785,-s*.121,1.283]],.124)
    f.plate(p.camo,s*3.199,1.911,3.808,1.958,.718,2.349,.858,.07,-s*.172)
    panel(f,p,s,p.ivory,[[1.57,1.476,-5.432],[2.472,1.379,-5.457],[4.93,1.462,-3.067],[3.192,2.721,-1.164],[1.221,2.686,-3.191]],[0,1,-1],[2.291,2.881])
    panel(f,p,s,p.gray,[[.041,1.312,-5.55],[2.429,1.316,-5.54],[2.087,-.147,-4.8],[.054,-.319,-4.728]],[0,0,-1],[1.161,1.803])
    panel(f,p,s,p.ivory,[[1.794,2.763,3.199],[3.302,2.756,1.277],[5.098,1.735,3.066],[3.977,2.259,4.38],[2.278,2.752,5.181]],[0,1,1],[2.715,3.439])
    for(let i=0;i<4;i++){
      const z=i*.941-1.261
      panel(f,p,s,i===1?p.gray:p.ivory,[[5.982,1.711,z],[6.117,.097,z],[6.117,.097,z+.823],[5.982,1.711,z+.823]],[1,0,0])
      panel(f,p,s,p.gray,[[5.982,1.71,z],[4.74,2.417,z],[4.74,2.417,z+.826],[5.982,1.71,z+.826]],[1,1,0],i===1?[5.13,5.917]:null)
    }
    vent(f,p,s*3.213,1.224,5.205,1.36,1.046,5,false)
    f.detail=1
    grip(f,p,s*3.23,1.932,5.211,1.253)
    f.box(p.dark,s*3.201,.568,5.199,.923,.193,.116)
    f.box(p.marker,s*3.201,.568,5.262,.419,.067,.074)
    // Raised exhaust guard and cupola periscopes above the stern apron.
    servicePanel(f,p,[s*5.237,.857,3.726],[s*.65,0,.761],1.003,.848)
    f.plate(p.camo,s*4.547,1.606,3.059,1.112,.712,1.071,.786,.06,-s*.389)
    servicePanel(f,p,[s*6.187,.991,.096],[s,.087,0],.676,1.189,true)
    servicePanel(f,p,[s*1.849,3.94,1.981],[s,.421,0],.811,.647,true)
    servicePanel(f,p,[s*3.486,3.216,.134],[s*.554,.833,0],1.765,.697,true)
    if(s===1)servicePanel(f,p,[0,2.787,4.583],[0,1,0],1.719,.892,true)
    liftingEye(f,p,s*3.669,2.205,4.576,s)
    f.loft(p.slate,'y',s*.618,4.441,2.719,[[-.227,.392,.479],[.163,.349,.353]],.138)
    f.box(p.hole,s*.618,4.496,2.937,.306,.112,.093)
    f.box(p.glass,s*.618,4.496,2.992,.234,.066,.021)
    f.box(p.dark,s*1.724,.761,-5.367,.817,.313,.334)
    f.box(p.optic,s*1.724,.756,-5.548,.638,.157,.095)
    for(let i=0;i<3;i++){
      const x=s*(.563+.74*i)
      f.box(p.slate,x,1.864,5.578,.089,1.291,.142)
      f.detail=2
      for(const t of sides)bolt(f,p.zinc,'z',1,x,1.864+t*.57,5.654,.028)
      f.detail=1
    }
    f.duct(p.slate,[[s*1.832,3.122,2.162],[s*2.696,2.535,2.772],[s*2.758,2.262,4.607],[s*2.721,1.941,4.977]],.109)
    f.detail=2
    f.duct(p.steel,[[s*.994,4.181,2.747],[s*1.072,4.475,2.723],[s*1.351,4.495,2.417],[s*1.357,4.163,2.076]],.025,6)
    f.duct(p.dark,[[s*2.438,1.088,5.195],[s*2.409,.958,5.616],[s*2.074,.761,5.806],[s*1.531,.711,5.711],[s*1.413,.883,5.464]],.043,6)
    f.duct(p.slate,[[s*2.498,1.081,5.186],[s*2.482,.957,5.614],[s*2.074,.677,5.836],[s*1.439,.633,5.711],[s*1.347,.853,5.464]],.028,6)
    for(let i=0;i<3;i++)rail(f,p,s*1.333,2.613+i*.177,5.02-i*.541,.857,0,.531,.047)
    rail(f,p,s*.717,4.641,2.101,0,0,.781,.051)
    f.detail=0
  }
  array(f,p,1.634,3.358,1.472,1.488,.784)
  array(f,p,1.927,3.313,1.472,1.281,.743)
  const sensor=f.joint(tower,0,2.093,-5.038,'sensor-gimbal')
  slit(f,p,0,0,0,2.303,.667,3)
  lens(f,p,-.977,.079,-.196,.199)
  return sensor
}


// Leviathan. The fore and aft trucks sit beneath a long pair of lift engine keels.
function leviathan(f,p,cfg,tower) {
  trunnions(f,p,cfg,[5.813,1.762,-3.763,1.104],[3.376,4.386,-4.651,.973])
  f.loft(p.slate,'z',0,0,0,[[-6.971,2.441,1.087,0,.621],[-4.453,4.652,3.286,0,1.027],[-1.144,5.211,3.877,0,1.37],[4.477,5.018,3.425,0,1.15],[5.421,3.224,2.257,0,1.226]],.299)
  f.loft(p.gray,'z',0,0,0,[[-7.227,1.543,.307,0,1.375],[-5.019,3.878,1.225,0,1.898],[1.143,3.769,1.281,0,2.92],[4.66,3.631,.889,0,2.413]],.212)
  f.loft(p.camo,'z',0,0,0,[[-7.914,1.227,.428,0,.036],[-7.651,2.331,.728,0,-.19],[-6.222,3.317,.981,0,-.298],[-4.784,3.926,1.331,0,.145]],.276)
  vent(f,p,0,-.09,-7.844,1.261,.487,4,false,-1)
  f.plate(p.camo,0,2.679,1.71,1.727,2.011,5.001,.627,.295)
  f.plate(p.gray,0,3.873,2.366,1.214,.695,3.763,.628,.611)
  f.plate(p.slate,0,1.327,4.898,2.579,2.577,1.52,.862,.127)
  vent(f,p,0,1.964,5.692,1.681,.814,5,true)
  badge(f,p,cfg,0,.934,5.752,.767)
  grip(f,p,0,.341,5.639,1.792)
  for(const s of sides){
    const x=s*3.441
    f.loft(p.camo,'z',x,0,0,[
      [-5.972,1.184,1.271,-s*.746,1.694],[-3.491,3.141,2.311,-s*.263,1.618],
      [1.61,3.723,3.426,0,1.673],[5.013,3.741,3.986,s*.248,1.973],[7.067,2.724,3.135,s*.49,2.012],
    ],.221)
    f.loft(p.ivory,'z',x,0,0,[[-5.643,.856,.413,-s*.744,2.347],[-2.147,2.276,1.107,-s*.247,2.72],[4.181,3.731,1.153,s*.239,3.462],[6.648,2.775,.649,s*.482,3.449]],.216)
    f.cylinder(p.dark,'x',s*4.729,1.762,-3.763,.782,1.698,12)
    f.plate(p.slate,x,3.328,-3.819,1.372,2.242,2.477,.893,-.833)
    // Tall, raked heat shields protect the stern thrust vanes.
    f.loft(p.gray,'y',x,0,4.624,[[1.684,.76,4.714,s*1.393],[3.814,.612,3.717,s*1.711,-.382],[5.606,.392,1.117,s*2.713,-1.611]],.216)
    panel(f,p,s,p.ivory,[[5.331,3.312,3.424],[5.479,3.47,6.593],[6.338,5.518,6.791],[6.338,5.484,5.717]],[1,0,0],[5.815,6.124])
    panel(f,p,s,p.gray,[[2.539,2.97,-4.623],[3.331,1.106,-4.924],[4.213,1.896,-3.762],[3.997,2.954,-2.217]],[0,0,-1],[3.144,3.56])
    panel(f,p,s,p.ivory,[[.043,1.655,-7.206],[1.532,1.407,-6.358],[1.968,2.567,-4.983],[.043,2.759,-4.263]], [0,1,-1],[.327,.799])
    panel(f,p,s,p.gray,[[.848,.158,-7.753],[1.271,-.533,-7.59],[2.153,-.37,-5.193],[1.861,.888,-5.81]],[1,0,-1],[1.394,1.667])
    for(let i=0;i<3;i++){
      const d=i*2.071-.969
      f.plate(p.dark,s*(5.012+.11*i),1.842,d+.792,1.021,1.639,1.449,.903,.373,-s*.288)
      f.box(p.slate,s*(5.253+.11*i),1.043,d+.564,.712,.221,1.286)
      panel(f,p,s,i===1?p.gray:p.ivory,[[5.093+.108*i,3.011,d+.13],[5.514+.118*i,.987,d-.366],[5.628+.118*i,.613,d+1.487],[5.211+.108*i,3.219,d+1.988]],[1,0,0])
      const x=s*(5.466+.113*i)
      servicePanel(f,p,[x,2.211,d+.91],[s,.225,-.105],1.211,.894,i!==1)
      f.detail=2
      for(const t of sides) {
        const a=d+.736+t*.368
        f.duct(p.slate,[[x+s*.088,1.681,a],[x+s*.245,1.657,a],[x+s*.283,1.396,a-.116],[x+s*.113,1.262,a-.125]],.024,6)
      }
      f.detail=0
    }
    const cx=s*3.937
    f.loft(p.slate,'z',cx,2.012,0,[[6.564,3.011,3.419],[7.416,2.926,3.212],[7.721,2.584,3.145]],.173)
    for(let j=0;j<3;j++){
      const y=1.139+.891*j
      f.loft(p.dark,'z',cx,y,0,[[7.53,2.263,.861],[8.04,2.56,.826],[8.238,2.424,.596]],.179)
      f.box(p.hole,cx,y,8.253,2.112,.419,.053)
      f.detail=1
      f.box(p.heat,cx,y,8.284,1.983,.128,.032)
      f.box(p.steel,cx,y+.237,8.224,2.211,.062,.238)
      for(let k=0;k<9;k++) {
        f.loft(p.slate,'z',cx+(k-4)*.217,y,8.324,[[-.129,.105,.459], [.101,.048,.453,s*.073]],0)
      }
      f.detail=2
      for(const t of sides) {
        f.box(p.slate,cx+t*1.104,y,8.287,.123,.393,.145)
        for(const q of sides)bolt(f,p.zinc,'z',1,cx+t*1.104,y+q*.122,8.368,.029)
      }
      f.detail=0
    }
    f.detail=1
    for(let i=0;i<3;i++){
      const z=2.223+i*1.073
      f.box(p.dark,s*3.548,3.867,z,1.833,.435,.877)
      for(let j=0;j<5;j++) f.box(p.slate,s*3.548,4.107,z+j*.161-.319,1.678,.087,.081)
    }
    f.box(p.dark,cx,3.404,7.826,1.161,.159,.302)
    for(const t of sides)f.box(p.marker,cx+t*.226,3.396,7.997,.314,.069,.069)
    liftingEye(f,p,s*2.48,3.953,4.76,s)
    servicePanel(f,p,[s*5.436,2.212,6.231],[s,.033,.221],1.087,1.334)
    servicePanel(f,p,[s*3.611,3.951,5.669],[0,1,.136],1.379,.892)
    servicePanel(f,p,[s*1.052,3.319,2.492],[0,1,.132],.751,1.803,true)
    f.duct(p.dark,[[s*2.274,3.247,1.962],[s*2.266,3.952,2.238],[s*2.406,4.199,3.611],[s*2.434,4.129,5.113],[s*2.656,3.682,5.733]],.039,6)
    f.duct(p.steel,[[s*1.241,1.574,4.628],[s*1.644,1.177,5.791],[s*2.277,.92,5.961],[s*2.773,1.212,6.819]],.193)
    f.duct(p.rubber,[[s*.776,2.473,4.262],[s*1.581,2.08,5.856],[s*2.263,1.872,5.791],[s*2.739,2.327,6.371]],.207)
    thimble(f,p,[s*1.684,2.049,5.847],[s*2.108,1.919,5.806],.213)
    thimble(f,p,[s*1.752,1.133,5.818],[s*2.123,.983,5.919],.199)
    vent(f,p,s*2.712,1.716,-5.974,.901,1.046,6,false,-1)
    f.detail=2
    for(let j=0;j<6;j++){
      const z=-3.651+j*.811
      f.box(p.slate,s*1.436,2.873+j*.168,z,.436,.242,.579)
      f.box(p.dark,s*1.436,2.999+j*.168,z,.363,.051,.319)
    }
    rail(f,p,s*3.916,3.369,7.592,1.497,0,.627,.059)
    f.detail=0
  }
  array(f,p,-.372,3.863,3.326,1.656,-.271)
  array(f,p,.351,3.913,3.051,1.092,.135)
  const sensor=f.joint(tower,0,.969,-7.078,'sensor-gimbal')
  f.plate(p.gray,0,0,0,2.294,.926,1.096,.89,.147)
  for(const s of sides) lens(f,p,s*.698,0,-.507,.221)
  lens(f,p,0,.029,-.583,.409)
  return sensor
}


// Colossus. A recessed helmet sits between the elevated magazines. The forearms
// turn forward beneath them, ending in deeply armored gun gauntlets.
function colossus(f,p,cfg,tower) {
  trunnions(f,p,cfg,[5.416,-.147,-3.182,1.237],[4.203,4.884,-1.931,1.181])
  f.loft(p.camo,'y',0,0,0,[[-.692,3.377,2.893],[.647,4.15,4.148],[2.875,6.96,4.775,0,.296],[4.261,5.132,3.388,0,-.163]],.273)
  f.loft(p.gray,'z',0,0,0,[[-2.926,2.085,1.131,0,2.329],[-1.679,6.818,2.487,0,2.732],[1.229,6.885,2.516,0,2.642]],.206)
  f.plate(p.dark,0,4.054,-1.134,3.495,1.291,2.609,.85,.158)
  f.plate(p.gray,0,2.616,1.792,4.572,4.681,2.621,.709,-.165)
  f.loft(p.slate,'z',0,0,0,[[2.342,2.316,4.953,0,2.677],[3.539,2.087,4.197,0,2.937]],.081)
  f.plate(p.ivory,0,4.967,2.451,2.583,.633,2.331,.769,-.316)
  badge(f,p,cfg,0,4.158,3.599,.769)
  grip(f,p,0,.949,3.611,1.536)
  vent(f,p,0,2.54,3.557,1.811,1.972,10,true)
  f.plate(p.camo,0,1.009,-1.907,2.859,2.092,1.754,.831,-.461)
  for(let i=0;i<3;i++){
    f.plate(i===2?p.ivory:p.gray,0,.62+i*.402,-2.703-.114*i,1.961+.22*i,.498,.871,.963,-.17)
  }
  f.box(p.slate,0,2.254,-3.399,1.111,.652,.102)
  chevron(f,p.stripe,'z',-1,0,2.254,-3.459,.661)
  for(const s of sides){
    f.cylinder(p.slate,'x',s*3.618,2.835,0,1.271,2.979,14)
    f.loft(p.ivory,'z',s*4.47,0,0,[[-2.586,1.731,1.339,-s*.149,2.632],[-1.213,3.652,2.137,0,2.628],[.738,3.462,2.635,0,2.766],[1.969,2.673,2.091,-s*.459,2.413]],.249)
    f.plate(p.dark,s*4.204,3.611,-1.372,1.656,2.122,2.694,.882,-.713)
    f.plate(p.gray,s*4.341,4.282,.849,2.912,2.747,2.29,.851,-.49,-s*.306)
    f.plate(p.slate,s*4.101,5.753,.557,2.661,.311,2.261,.903,-.168)
    // Boxed spares feed forward to the shoulder mounts.
    for(let i=0;i<3;i++){
      const x=s*(3.391+i*.704)
      f.loft(i===0?p.camo:p.ivory,'z',x,4.546,0,[[.373,.693,2.089],[1.755,.687,2.277],[2.422,.632,1.878]],.088)
      f.detail=1
      f.box(p.slate,x,4.536,2.435,.543,1.662,.171)
      servicePanel(f,p,[x,4.897,2.521],[0,0,1],.509,.746,true)
      f.box(p.steel,x,4.347,2.552,.433,.111,.189)
      f.box(p.amber,x,3.97,2.536,.312,.146,.061)
      f.box(p.marker,x,3.802,2.543,.171,.048,.092)
      f.detail=2
      stencil(f,p,'z',1,x,3.969,2.569,.227)
      for(const t of sides)bolt(f,p.zinc,'z',1,x+t*.167,4.161,2.547,.039)
      f.detail=0
    }
    f.bind(cfg.links[s>0?1:0])
    f.loft(p.slate,'y',s*5.426,0,.227,[[-.736,1.943,2.186],[.651,2.468,2.357],[2.459,2.294,2.998,-s*.633,.38]],.247)
    f.loft(p.camo,'z',s*5.416,0,0,[[-3.438,2.632,1.417,0,-.313],[-1.934,3.213,2.437,0,-.008],[-.13,2.729,2.157,0,-.127],[1.568,1.916,1.671,0,.018]],.247)
    f.cylinder(p.dark,'x',s*5.397,.168,.326,.944,2.589,12)
    f.cylinder(p.steel,'x',s*6.686,.168,.326,.772,.273,12)
    f.cylinder(p.slate,'x',s*6.831,.168,.326,.532,.206,8)
    for(let j=0;j<3;j++){
      const x=s*(4.549+j*.879)
      f.loft(p.ivory,'z',x,0,0,[[-3.99,.658,.376,0,.972],[-3.629,.843,.68,0,1.107],[-2.569,.823,.701,0,1.207],[-1.892,.767,.513,0,.963]],.181)
      f.detail=1
      f.box(p.dark,x,1.508,-2.897,.589,.08,.428)
      f.detail=0
    }
    f.bind(tower)
    panel(f,p,s,p.ivory,[[.064,2.851,-3.286],[.071,1.542,-3.172],[2.106,1.307,-2.627],[3.536,2.819,-2.223],[2.717,3.851,-2.512]],[0,0,-1],[1.471,1.931])
    panel(f,p,s,p.gray,[[1.387,3.117,-2.974],[1.025,4.72,-1.432],[1.819,4.99,-.738],[2.893,3.798,-2.337]],[0,0,-1],[1.488,1.914])
    panel(f,p,s,p.edge,[[4.839,2.119,-2.328],[6.347,1.633,-1.511],[6.459,2.883,-.746],[5.947,3.421,-1.114],[5.592,3.49,-2.214]],[1,0,-1],[5.887,6.172])
    f.bind(cfg.links[s>0?1:0])
    panel(f,p,s,p.ivory,[[6.83,-.698,-3.72],[7.064,.902,-3.597],[7.044,1.006,-1.881],[6.672,.53,-.402],[6.596,-.638,-.636]],[1,0,0])
    f.bind(tower)
    panel(f,p,s,p.gray,[[3.032,3.325,1.948],[5.576,3.591,1.429],[5.657,2.077,1.688],[4.458,1.496,2.213],[2.891,1.943,2.182]],[0,0,1],[4.582,5.073])
    f.loft(p.camo,'y',s*1.918,0,2.104,[[.586,.913,1.387],[3.671,1.413,1.979,s*.149],[4.591,1.074,1.599,s*.119]],.151)
    f.detail=1
    f.bind(cfg.links[s>0?1:0])
    f.detail=1
    ram(f,p,[s*5.321,2.319,1.287],[s*5.606,.219,1.484],.274)
    f.duct(p.rubber,[[s*5.118,2.613,1.482],[s*4.632,1.821,2.312],[s*4.686,.611,2.134],[s*5.437,.144,1.073]],.194)
    f.bind(tower)
    f.detail=1
    f.duct(p.steel,[[s*1.742,3.887,2.446],[s*1.61,3.507,3.471],[s*1.281,1.662,3.547],[s*1.713,.814,2.462]],.181)
    f.bind(cfg.links[s>0?1:0])
    f.detail=1
    thimble(f,p,[s*4.652,1.371,2.245],[s*4.671,.924,2.181],.206)
    thimble(f,p,[s*4.723,1.969,2.158],[s*4.906,2.268,1.842],.244)
    f.bind(tower)
    f.detail=1
    thimble(f,p,[s*1.585,3.369,3.477],[s*1.497,2.871,3.497],.191)
    thimble(f,p,[s*1.409,2.381,3.519],[s*1.322,1.89,3.539],.191)
    f.duct(p.dark,[[s*1.12,3.611,2.866],[s*1.294,3.241,3.534],[s*1.152,2.596,3.683],[s*1.109,1.537,3.661],[s*1.963,.84,2.321]],.048,6)
    servicePanel(f,p,[s*3.82,2.664,2.236],[s*.244,.114,1],1.071,.879)
    servicePanel(f,p,[s*5.667,4.747,.788],[s,.279,0],1.282,1.447,true)
    f.bind(cfg.links[s>0?1:0])
    f.detail=1
    servicePanel(f,p,[s*5.482,-.019,1.588],[0,0,1],1.116,.831)
    f.bind(tower)
    f.detail=1
    servicePanel(f,p,[s*1.913,4.07,2.984],[0,.176,1],.677,.549)
    if(s===1)steps(f,p,0,1.827,3.786,5,.417)
    liftingEye(f,p,s*4.679,5.917,.375,s)
    f.box(p.slate,s*.241,2.476,3.744,.052,1.824,.218)
    for(let i=0;i<5;i++) {
      const y=1.497+i*.438
      f.box(p.slate,s*2.086,y,3.019,.919,.301,.413)
      f.box(p.hole,s*2.086,y,3.241,.749,.187,.073)
      f.box(p.heat,s*2.086,y,3.284,.591,.057,.024)
      for(let j=0;j<4;j++) f.box(p.steel,s*2.086+(j-1.5)*.156,y,3.307,.023,.193,.06)
    }
    f.detail=2
    rail(f,p,s*4.126,3.528,2.391,1.594,0,.341,.059)
    rail(f,p,s*1.071,4.014,3.456,0,.846,.381,.048)
    f.detail=0
  }
  const sensor=f.joint(tower,0,4.429,-2.117,'sensor-gimbal')
  f.loft(p.camo,'y',0,0,0,[[-.992,.993,1.716,0,.526],[.172,2.01,2.072,0,.238],[.704,1.818,1.741]],.212)
  f.plate(p.ivory,0,.641,-.277,2.228,.788,2.841,.697,.617)
  slit(f,p,0,.024,-1.467,1.463,.412,2)
  f.plate(p.slate,0,-.461,-1.24,.844,.703,1.02,.989,.071)
  vent(f,p,0,-.463,-1.79,.63,.437,3,false,-1)
  for(const s of sides){
    f.cylinder(p.dark,'x',s*.979,-.067,-.261,.537,.434,12)
    panel(f,p,s,p.ivory,[[.386,-.73,-1.706],[.846,-.086,-1.641],[1.216,-.128,-.339],[.988,-.641,-.26]],[1,0,-1])
  }
  return sensor
}

export function siege(f,p,cfg,tower) {
  f.bind(tower)
  const build = [monolith,citadel,leviathan,dreadnought,colossus][cfg.index-15]
  return build(f,p,cfg,tower)
}
