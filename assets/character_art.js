'use strict'
// Original station humanoids. Geometry is authored from small reusable ring
// meshes and articulated joints, not downloaded models, skins or game sprites.
// All vertices use the existing movement stream; no new GPU program/buffer/draw.
const StationHumanArt=(()=>{
 const GL_TAU=Math.PI*2
 const dark='#182a36',sole='#111b28',skinShadow='#934f3d',stitch='#b7a18a'
 const residents=[
  // height, build, skin, hair, jacket, pants, style, accessory, clothing
  [.99,1.00,'#d6a077','#624139','#277d72','#283646','sweep','pin','long'],
  [1.025,1.06,'#815338','#2b2526','#775036','#233142','cap','brass','work'],
  [.98,.94,'#e2ac91','#342b3b','#a74765','#263347','sweep','pin','jacket'],
  [1.00,.94,'#c39770','#544136','#66577e','#2b3d4c','short','glasses','vest'],
  [.96,1.02,'#a96949','#302827','#507b92','#263441','bun','apron','work'],
  [1.025,.99,'#d3a27f','#5e4031','#a6603d','#273746','short','satchel','jacket'],
  [.92,.92,'#e3b998','#a06030','#747b46','#354234','cap','apron','vest'],
  [1.02,1.04,'#926246','#382c27','#436b89','#273646','cap','stripe','work'],
  [.98,.94,'#b78062','#583446','#8c4c78','#283649','bob','headset','jacket'],
  [.94,.98,'#d9ad84','#75533e','#527e60','#293a3c','bun','apron','work'],
  [1.015,1.08,'#99674e','#35292c','#785a88','#2a3440','short','belt','work'],
  [1.00,.97,'#e0ae86','#613a37','#9c633e','#283b4c','cap','brass','long'],
  [1.00,.98,'#be8766','#3b2c28','#76538c','#25344b','sweep','pin','vest'],
  [1.015,.94,'#dcb690','#695043','#907046','#273744','short','glasses','vest'],
  [.96,.98,'#a77554','#3e292a','#3d8375','#263942','bob','belt','work'],
  [1.015,.98,'#cea17c','#4d3632','#4d7295','#29384b','cap','headset','jacket']
 ]
 const player=[1.015,1,'#d4a783','#4b362e','#e2e0c9','#25394a','sweep','pin','jacket']
 // Optional ORIGINAL visitor clothing only, not likeness or source game models.
 const visitors=Object.freeze({
  'field-visitor':[1.025,1.08,'#9c6b51','#33292a','#79515b','#2d3e45','short','pin','jacket'],
  'casual-visitor':[.99,.95,'#d0a07e','#35313a','#52677b','#25323e','sweep','satchel','jacket'],
  'ambient-porter':[.96,1.02,'#c28e6e','#674738','#526f56','#2c3d45','cap','brass','long'],
  'ambient-commuter':[1.015,.94,'#9d6c50','#362a32','#68718b','#26384a','short','satchel','jacket']
 })
 const cache=new Map(),portraitsCache=new Map()
 const point=[0,0,0]
 let receiver=null,actorYaw=0,actorCos=1,actorSin=0,count=0,lastStats={vertices:0,lod:'near',portrait:false}
 function v(x,y,z,light,color){
  const X=x*actorCos+z*actorSin,Z=z*actorCos-x*actorSin
  if(receiver)receiver(X,y,Z,light,color)
  else{point[0]=X;point[1]=y;point[2]=Z;vertex(point,color,light)}
  count++
 }
 function tri(a,b,c,col,light=1){
  v(a[0],a[1],a[2],light,col);v(b[0],b[1],b[2],light,col);v(c[0],c[1],c[2],light,col)
 }
 // Ring templates use normalized local X/Z radii, Y profile and per-facet
 // lighting. Caps are triangles (not degenerate quads). Built once per LOD.
 function ringTemplate(profile,n,style='round',closed=true){
  const data=[],rings=[]
  for(let r=0;r<profile.length;r++){
   const [y,rx,rz]=profile[r],row=[]
   for(let j=0;j<n;j++){
    const a=j*GL_TAU/n,xx=Math.sin(a),zz=Math.cos(a)
    const pow=style==='bevel'?.55:1
    row.push([Math.sign(xx)*Math.pow(Math.abs(xx),pow)*rx,y,Math.sign(zz)*Math.pow(Math.abs(zz),pow)*rz])
   }
   rings.push(row)
  }
  function push(a,b,c,l){for(const p of [a,b,c])data.push(p[0],p[1],p[2],l)}
  for(let r=0;r<rings.length-1;r++)for(let j=0;j<n;j++){
   const k=(j+1)%n,a=rings[r][j],b=rings[r][k],c=rings[r+1][j],d=rings[r+1][k]
   const angle=(j+.5)*GL_TAU/n
   const light=.87+.14*Math.cos(angle-.65)+.035*(r===rings.length-2)
   const lo=profile[r][1]===0&&profile[r][2]===0,hi=profile[r+1][1]===0&&profile[r+1][2]===0
   if(lo)push(a,d,c,light)
   else if(hi)push(a,b,c,light)
   else{push(a,b,d,light);push(a,d,c,light)}
  }
  // Closed end surfaces for legs/clothes when profile doesn't have a point.
  const first=profile[0],last=profile.at(-1)
  if(closed&&(first[1]!==0||first[2]!==0))for(let j=0;j<n;j++)push([0,first[0],0],rings[0][(j+1)%n],rings[0][j],.69)
  if(closed&&(last[1]!==0||last[2]!==0))for(let j=0;j<n;j++)push([0,last[0],0],rings.at(-1)[j],rings.at(-1)[(j+1)%n],1.05)
  return new Float32Array(data)
 }
 function hairTemplate(n,long){
  // Front hairline rides above eyes; side/back descend around skull.
  const data=[],rings=[]
  for(let r=0;r<4;r++){
   const arr=[]
   for(let j=0;j<n;j++){
    const a=j*GL_TAU/n,c=Math.cos(a),front=Math.max(0,c)
    const y=r===0?(long?.09:.30)+(long?.52:.36)*front:r===1?.69:r===2?.91:1.02
    const radius=r===0?(long?.96:.91):r===1?1.04:r===2?.72:0
    arr.push([Math.sin(a)*radius,y,c*radius])
   }
   rings.push(arr)
  }
  const push=(a,b,c,l)=>{for(const q of [a,b,c])data.push(q[0],q[1],q[2],l)}
  for(let r=0;r<3;r++)for(let j=0;j<n;j++){
   const k=(j+1)%n,a=rings[r][j],b=rings[r][k],c=rings[r+1][j],d=rings[r+1][k],l=.84+.17*Math.cos((j+.5)*GL_TAU/n-.8)
   if(r===2)push(a,b,c,l);else{push(a,b,d,l);push(a,d,c,l)}
  }
  return new Float32Array(data)
 }
 function meshes(low){
  const key=low?'far':'near'
  if(cache.has(key))return cache.get(key)
  const n=low?6:8,m=low?4:6
  const o={
   // head has sculpted jaw, cheek, temples and crown; not a box or capsule face.
   head:ringTemplate(low?[[0,0,0],[.18,.79,.72],[.53,1,1],[.84,.79,.79],[1,0,0]]:[[0,0,0],[.07,.62,.60],[.28,.90,.83],[.57,1,1],[.79,.92,.91],[.94,.61,.63],[1,0,0]],low?6:10),
   hair:hairTemplate(low?6:8,false),bob:hairTemplate(low?6:8,true),
   torso:ringTemplate(low?[[0,.83,.84],[.40,.76,.82],[.84,1,1],[1,.52,.56]]:[[0,.83,.84],[.31,.75,.82],[.73,1,1],[.93,.84,.83],[1,.52,.56]],n),
   coat:ringTemplate(low?[[0,1.03,1],[.50,.80,.87],[.85,1,1],[1,.63,.68]]:[[0,1.03,1.0],[.28,.86,.91],[.64,.79,.85],[.86,1,1],[1,.63,.68]],n),
   pelvis:ringTemplate([[0,.77,.75],[1,.96,.90]],m),
   // Articulated pieces overlap neighboring clothing/joints; internal caps
   // are omitted. Rounded form comes from differing end radii, not block joints.
   limb:ringTemplate([[0,1.0,.98],[1,.76,.76]],m,'round',false),
   fore:ringTemplate([[0,.98,.95],[1,.68,.68]],m,'round',false),
   ellipsoid:ringTemplate([[0,0,0],[.43,1,1],[1,0,0]],low?4:6),
   boot:ringTemplate([[0,.90,.94],[.32,1,1],[1,.58,.65]],m,'bevel'),
   cap:ringTemplate([[0,.92,.90],[.47,1,1],[.84,.73,.70],[1,.33,.36]],n,'bevel'),
   brim:ringTemplate([[0,.92,.91],[.26,1,1],[1,.96,.96]],m,'bevel'),
   bag:ringTemplate([[0,.77,.80],[.12,1,1],[.85,1,1],[1,.76,.77]],m,'bevel'),
   dot:ringTemplate([[0,0,0],[.5,1,1],[1,0,0]],4)
  }
  cache.set(key,o);return o
 }
 function mesh(template,cx,cy,cz,sx,sy,sz,col,yaw=0){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  for(let k=0;k<template.length;k+=4){
   const x=template[k]*sx,z=template[k+2]*sz
   v(cx+x*c+z*s,cy+template[k+1]*sy,cz+z*c-x*s,template[k+3],col)
  }
 }
 function segment(template,ax,ay,az,bx,by,bz,rx,rz,col){
  let dx=bx-ax,dy=by-ay,dz=bz-az,len=Math.hypot(dx,dy,dz)
  if(len<.00001)return
  dx/=len;dy/=len;dz/=len
  // Local right vector from the axis × +Z, with a non-collinear fallback.
  let ux=dy,uy=-dx,uz=0,l=Math.hypot(ux,uy)
  if(l<.00001){ux=dz;uy=0;uz=-dx;l=Math.hypot(ux,uz)}
  ux/=l;uy/=l;uz/=l
  const vx=dy*uz-dz*uy,vy=dz*ux-dx*uz,vz=dx*uy-dy*ux
  for(let i=0;i<template.length;i+=4){
   const x=template[i]*rx,z=template[i+2]*rz,y=template[i+1]*len
   v(ax+ux*x+vx*z+dx*y,ay+uy*x+vy*z+dy*y,az+uz*x+vz*z+dz*y,template[i+3],col)
  }
 }
 function frontPatch(x1,y1,x2,y2,z,col){
  tri([x1,y1,z],[x2,y1,z],[x2,y2,z],col,.98)
  tri([x1,y1,z],[x2,y2,z],[x1,y2,z],col,.98)
 }
 function frontTri(a,b,c,col){tri(a,b,c,col,1)}
 function pose(i,style,low,time,phase,walk,accent,coat){
  const m=meshes(low)
  const [height,build,skin,hair,jacket,pants,hairStyle,accessory,clothes]=style
  const cloth=coat||jacket,H=height,W=build
  const progress=walk?(i<0?phase*.62:phase):0
  const wave=Math.sin(progress),lift=Math.sin(progress*2)
  const bob=walk?.018+.025*Math.abs(lift):.009*Math.sin(time*1.8+i*.39)
  const idleSway=walk?.006*wave:.007*Math.sin(time*1.2+i*.57)
  const Y=n=>n*H+bob
  const X=n=>n*W+idleSway
  // Stable grounded boots and bent articulated knees: alternating swing foot
  // lifts slightly; stance foot is at the walk-plane height.
  for(const sign of [-1,1]){
   const stride=walk?sign*wave:0,footLift=walk?Math.max(0,stride)*.060:0
   const hipX=X(sign*.12),ankleX=sign*.125*W,footZ=stride*.205
   const kneeY=Y(.355)+footLift*.36,kneeZ=footZ*.52+(walk?Math.max(0,stride)*.062:0)
   segment(m.limb,hipX,Y(.69),0,ankleX,kneeY,kneeZ,.108*W,.112*W,pants)
   segment(m.fore,ankleX,kneeY,kneeZ,ankleX,.105*H+footLift,footZ,.093*W,.091*W,pants)
   mesh(m.boot,ankleX,.024+footLift,footZ+.055,.101*W,.122*H,.163*W,sole)
   if(!low)frontPatch(ankleX-.056*W,.065+footLift,ankleX+.056*W,.079+footLift,footZ+.205*W,stitch)
  }
  mesh(m.pelvis,X(0),Y(.57),0,.228*W,.175*H,.149*W,pants)
  const long=clothes==='long',base=long?.49:.67
  mesh(long?m.coat:m.torso,X(0),Y(base),0,.276*W,(1.205-base)*H,.164*W,cloth)
  // Layered collar, narrow front seam, cuffs and an actual tapered body shape.
  const seamZ=.165*W
  frontPatch(X(-.012),Y(.77),X(.012),Y(1.06),seamZ+0.005,dark)
  const collarY=Y(1.191)
  frontTri([X(-.10),collarY,.105*W],[X(-.017),Y(1.055),.164*W],[X(-.138),Y(1.115),.145*W],dark)
  frontTri([X(.10),collarY,.105*W],[X(.017),Y(1.055),.164*W],[X(.138),Y(1.115),.145*W],dark)
  if(!low){
   // Tiny lapel pin/piping follows each resident's original identity color.
   frontPatch(X(.115),Y(1.092),X(.16),Y(1.116),.152*W,accent)
   frontPatch(X(-.17),Y(.86),X(-.085),Y(.875),.157*W,stitch)
   frontPatch(X(.085),Y(.86),X(.17),Y(.875),.157*W,stitch)
  }
  if(accessory==='apron'){
   frontTri([X(-.16),Y(.69),.17*W],[X(.16),Y(.69),.17*W],[X(.12),Y(1.035),.177*W],'#d2c4a4')
   frontTri([X(-.16),Y(.69),.17*W],[X(.12),Y(1.035),.177*W],[X(-.12),Y(1.035),.177*W],'#d2c4a4')
   if(!low)frontPatch(X(-.075),Y(.77),X(.075),Y(.84),.184*W,'#a28c73')
  }else if(accessory==='stripe'){
   frontPatch(X(-.205),Y(.93),X(.205),Y(.984),.168*W,accent)
  }else if(accessory==='satchel'){
   mesh(m.bag,X(.03),Y(.76),-.18*W,.18*W,.35*H,.095*W,'#694c3e')
   frontTri([X(-.19),Y(1.17),.147*W],[X(-.145),Y(1.17),.147*W],[X(.18),Y(.78),.17*W],'#634b3d')
   frontTri([X(-.19),Y(1.17),.147*W],[X(.18),Y(.78),.17*W],[X(.13),Y(.78),.17*W],'#634b3d')
  }else if(accessory==='belt'){
   mesh(m.pelvis,X(0),Y(.66),0,.23*W,.044*H,.173*W,dark)
   mesh(m.bag,X(.185),Y(.64),.035*W,.067*W,.13*H,.077*W,'#745440')
  }else if(accessory==='brass'){
   frontPatch(X(-.13),Y(.98),X(-.058),Y(1.035),.171*W,'#c89c62')
  }
  // Shoulder/elbow/wrist chain swings opposite to legs, with relaxed elbows.
  for(const sign of [-1,1]){
   const arm=walk?-sign*wave:Math.sin(time*1.12+i*.85)*.085
   const shoulderX=X(sign*.254),elbowX=X(sign*.30),wristX=X(sign*.295)
   const shoulderY=Y(1.145),elbowY=Y(.91)+Math.abs(arm)*.018,wristY=Y(.70)+Math.max(0,arm)*.04
   const elbowZ=arm*.106,wristZ=arm*.176+.035
   segment(m.limb,shoulderX,shoulderY,0,elbowX,elbowY,elbowZ,.090*W,.091*W,cloth)
   const rolled=clothes==='work'&&accessory!=='stripe'
   segment(m.fore,elbowX,elbowY,elbowZ,wristX,wristY,wristZ,.071*W,.075*W,rolled?skin:cloth)
   segment(m.fore, wristX,wristY+.037,wristZ,wristX,wristY-.009,wristZ,.064*W,.065*W,rolled?accent:dark)
   mesh(m.ellipsoid,wristX,wristY-.062,wristZ,.057*W,.09*H,.052*W,skin)
  }
  mesh(m.fore,X(0),Y(1.147),0,.084*W,.13*H,.079*W,skin)
  const hx=X(0),hy=Y(1.247),headW=.168*W,headH=.332*H,headD=.150*W
  const headYaw=walk?Math.sin(progress)*.035:Math.sin(time*.58+i*.96)*.105
  const cs=Math.cos(headYaw),ss=Math.sin(headYaw)
  const hp=(x,z)=>[hx+x*cs+z*ss,z*cs-x*ss]
  const part=(meshType,x,y,z,sx,sy,sz,color)=>{
   const a=hp(x*W,z*W);mesh(meshType,a[0],hy+y*H,a[1],sx*W,sy*H,sz*W,color,headYaw)
  }
  mesh(m.head,hx,hy,0,headW,headH,headD,skin,headYaw)
  mesh(hairStyle==='bob'?m.bob:m.hair,hx,hy+.012*H,0,headW*1.035,headH,headD*1.055,hair,headYaw)
  if(hairStyle==='bun')part(m.ellipsoid,0,.255,-.125,.089,.135,.087,hair)
  if(hairStyle==='sweep')part(m.ellipsoid,-.07,.256,.082,.102,.105,.095,hair)
  if(hairStyle==='cap'){
   part(m.cap,0,.225,0,.181,.108,.151,jacket===cloth?dark:cloth)
   part(m.brim,0,.233,.083,.189,.026,.159,dark)
   if(!low)part(m.dot,0,.271,.147,.021,.038,.013,accent)
  }
  if(accessory==='headset'){
   for(const s of [-1,1])part(m.ellipsoid,s*.173,.113,0,.036,.112,.064,dark)
   part(m.brim,0,.289,0,.182,.021,.139,dark)
  }else if(!low){
   for(const s of [-1,1])part(m.ellipsoid,s*.16,.092,-.006,.022,.076,.036,skin)
  }
  // Front facial features are geometry, not texture or source art. Far LOD
  // retains dark eye dots and nose so the figure still reads as a person.
  const blink=(time+i*.89)%5<.095
  for(const s of [-1,1]){
   if(!low&&!blink)part(m.dot,s*.065,.194,.136,.029,.025,.012,'#f3e1ca')
   part(m.dot,s*.065,.197,.146,.014,blink?.008:.025,.009,'#292934')
   if(!low)part(m.dot,s*.069,.231,.136,.031,.012,.009,hair)
  }
  part(m.dot,0,.143,.151,.022,.051,.025,skin)
  part(m.dot,0,.096,.12,.033,.012,.013,skinShadow)
  if(accessory==='glasses'&&!low){
   // Two lightweight eyeglass bars, no dark opaque lens blocking expressions.
   for(const s of [-1,1])part(m.dot,s*.065,.228,.152,.056,.012,.01,'#ddbc7d')
   part(m.dot,0,.212,.158,.035,.011,.009,'#ddbc7d')
  }
 }
 function render(x,z,i,angle,step,walking,override=null,forceLow=false){
  if(!Number.isFinite(x)||!Number.isFinite(z))return false
  const style=override|| (i<0?player:residents[i]);if(!style)return false
  const oldX=shiftX,oldZ=shiftZ
  shiftX=x;shiftZ=z
  if(!override&&i>=0&&portraits[i]){
   // Existing imported local portrait remains the real visible representation.
   pillar(0,.046,0,.42,0,'#242038',10);shiftX=oldX;shiftZ=oldZ
   lastStats={vertices:0,lod:'portrait',portrait:true};return true
  }
  const time=typeof t==='number'&&Number.isFinite(t)?t:0
  // Camera is near the player in the existing room renderer.
  const vd=typeof view!=='undefined'?Math.hypot(x-view.x,z-view.z):0
  const low=forceLow||((i>=0||override!==null)&&vd>5.8)
  const yaw=Number.isFinite(angle)?angle:0
  actorYaw=yaw;actorCos=Math.cos(yaw);actorSin=Math.sin(yaw);count=0
  const accent=typeof colors!=='undefined'&&i>=0&&colors[i]?colors[i]:'#e8be86'
  const coat=i<0&&!override&&typeof save!=='undefined'&&typeof coats!=='undefined'?coats[save.coat]:null
  try{pose(i,style,low,time,Number.isFinite(step)?step:0,!!walking,accent,coat)}
  finally{shiftX=oldX;shiftZ=oldZ}
  lastStats={vertices:count,lod:low?'far':'near',portrait:false};return true
 }
 function preview(u,w,i,walking){
  if(typeof document==='undefined'||typeof document.createElement!=='function'||typeof c==='undefined'||!c||typeof c.drawImage!=='function')return false
  const style=i<0?player:residents[i];if(!style)return false
  const coat=i<0&&typeof save!=='undefined'&&typeof coats!=='undefined'?coats[save.coat]:null
  const key=i+':'+(coat||'')
  let image=portraitsCache.get(key)
  if(!image){
   image=document.createElement('canvas');image.width=48;image.height=64
   const p=image.getContext('2d');if(!p)return false
   const triangles=[],q=[]
   actorYaw=.23;actorCos=Math.cos(actorYaw);actorSin=Math.sin(actorYaw)
   receiver=(x,y,z,l,col)=>{q.push([x,y,z,l,col]);if(q.length===3){triangles.push(q.slice());q.length=0}}
   try{pose(i,style,false,0,0,false,typeof colors!=='undefined'&&i>=0&&colors[i]?colors[i]:'#e8be86',coat)}
   finally{receiver=null}
   triangles.sort((a,b)=>a.reduce((n,v)=>n+v[2],0)-b.reduce((n,v)=>n+v[2],0))
   const color=(col,l)=>{const n=parseInt(col.slice(1),16);return 'rgb('+[n>>16,n>>8&255,n&255].map(x=>Math.max(0,Math.min(255,Math.round(x*l)))).join(',')+')'}
   for(const tri of triangles){
    p.beginPath()
    for(let j=0;j<3;j++){
     const x=24+tri[j][0]*31,y=61-tri[j][1]*32+tri[j][2]*5
     if(j)p.lineTo(x,y);else p.moveTo(x,y)
    }
    p.closePath();p.fillStyle=color(tri[0][4],tri[0][3]);p.fill()
   }
   if(portraitsCache.size>=24)portraitsCache.delete(portraitsCache.keys().next().value)
   portraitsCache.set(key,image)
  }
  const time=typeof t==='number'&&Number.isFinite(t)?t:0
  c.drawImage(image,u-18,w-48+(walking?Math.sin(time*11):Math.sin(time*2+i))*.45,36,48)
  return true
 }
 return Object.freeze({draw:render,preview,presets:Object.keys(visitors),drawPreset(name,x,z,angle,step,walk,lowDetail=false){return visitors[name]?render(x,z,-1,angle,step,walk,visitors[name],!!lowDetail):false},
  stats(){return {...lastStats,templates:cache.size,thumbnails:portraitsCache.size}}})
})()
function drawStationHuman(x,z,i,angle,step,walk){return StationHumanArt.draw(x,z,i,angle,step,walk)}
function drawStationHumanPreset(name,x,z,angle,step,walk,lowDetail=false){return StationHumanArt.drawPreset(name,x,z,angle,step,walk,lowDetail)}
function drawStationHumanThumbnail(u,v,i,walking){return StationHumanArt.preview(u,v,i,walking)}
