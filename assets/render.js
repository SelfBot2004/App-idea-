'use strict'
// World space is metres, Y up. The GPU and hit tests use the same camera.
const screen=document.querySelector('#world'),glass=document.querySelector('#glass')
const pen=glass.getContext('2d'),gl=screen.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:false})
const view={x:0,z:0,height:4.7,back:11,tilt:.29,lens:1.04,yaw:0,turnS:0,turnC:1}
let width=0,height=0,ratio=1,program,staticBuffer,movingBuffer,uniforms={}
const sin=Math.sin,cos=Math.cos,pi=Math.PI,tau=2*pi
const limit=(v,lo,hi)=>Math.max(lo,Math.min(v,hi))
function size(){
 ratio=Math.min(devicePixelRatio||1,864/innerHeight,1680/innerWidth)
 width=Math.round(innerWidth*ratio);height=Math.round(innerHeight*ratio)
 for(let el of [screen,glass]){el.width=width;el.height=height}
 if(gl)gl.viewport(0,0,width,height)
}
function project(x,y,z){
 const k=view,dx=x-k.x,dzWorld=z-k.z,dy=y-k.height
 const right=dx*k.turnC-dzWorld*k.turnS,dz=k.back-dx*k.turnS-dzWorld*k.turnC
 const depth=dz*cos(k.tilt)-dy*sin(k.tilt)
 const scale=height*k.lens/depth
 return [right*scale+width*.5,height*.5-(dy*cos(k.tilt)+dz*sin(k.tilt))*scale,scale,depth]
}
function ground(px,py){
 const k=view,s=sin(k.tilt),c=cos(k.tilt),v=(height*.5-py)/(height*k.lens)
 const depth=k.height/Math.max(.01,s-v*c)
 const right=(px-width*.5)*depth/(height*k.lens),back=k.back-(depth-k.height*s)/c
 return [k.x+right*k.turnC+back*k.turnS,k.z-right*k.turnS+back*k.turnC]
}
// Opt-in cinematic frame for the expanded Power Junction. Read only the
// authoritative walk bounds/player, never invent a bay or move a collision.
// travel.camera() uses this helper before its existing compact-room policy.
// Projection/hit geometry above is deliberately unchanged.
function renderLargeHubActive(){
 if(typeof area==='undefined'||area!==8||typeof bounds==='undefined'||!Array.isArray(bounds)||bounds.length!==4||!bounds.every(Number.isFinite))return false
 const spanX=bounds[1]-bounds[0],spanZ=bounds[3]-bounds[2]
 return spanX>0&&spanZ>0&&(spanX>=26||spanZ>=11)
}
function renderLongitudinalHubActive(){
 return renderLargeHubActive()&&bounds[3]-bounds[2]>=24&&(bounds[3]-bounds[2])>(bounds[1]-bounds[0])*1.4
}
// Manual input is expressed in screen coordinates, unlike route cells.
// Called only for nonzero manual input in move(), before the usual collision
// resolution. The orthonormal basis preserves input speed/analog magnitude.
function renderScreenMove(dx,dz){
 if(!renderLongitudinalHubActive()||!gl)return [dx,dz]
 return [dx*view.turnC+dz*view.turnS,-dx*view.turnS+dz*view.turnC]
}
// Long opposing rows need a closer traveling eye, not a distant overview.
// Use the actual hall bounds and navigation target, preserving all physics.
function renderLongitudinalCamera(blend){
 const [xmin,xmax,zmin,zmax]=bounds,spanX=xmax-xmin,spanZ=zmax-zmin
 const aspect=limit(width/Math.max(1,height),.55,3.0)
 const closer=typeof save!=='undefined'&&save.zoom===1
 const wideBack=12.2+Math.max(0,1.45-aspect)*1.65
 const back=wideBack-(closer?2.65:0)
 const eyeHeight=back*(closer?.435:.445),tilt=closer?.26:.215
 const depth=back*cos(tilt)+eyeHeight*sin(tilt),halfWorld=aspect*depth/(2*view.lens)
 const reduced=typeof renderReduce!=='undefined'&&!!renderReduce?.matches
 const routeTarget=typeof target!=='undefined'?target:null
 const leadX=!reduced&&Number.isFinite(routeTarget?.x)?limit((routeTarget.x-player.x)*.10,-.95,.95):0
 const leadZ=!reduced&&Number.isFinite(routeTarget?.z)?limit((routeTarget.z-player.z)*.075,-.85,.85):0
 const midpoint=(xmin+xmax)*.5
 // Tilt the view towards the long-side portal as the player walks to it,
 // without turning around, rotating controls or showing the hidden exterior.
 const yaw=gl?limit(.055-.32*(player.x-midpoint)/(spanX*.5),-.32,.34):0
 const turn=sin(yaw)
 const bias=Math.min(closer?1.30:1.85,halfWorld*.15)
 const margin=Math.min(spanX*.36,Math.max(1.6,halfWorld*.46))
 let cx=limit(limit(player.x+bias+leadX,xmin+margin,xmax-margin),player.x-halfWorld*.49,player.x+halfWorld*.49)
 // The eye must remain inside the open width between opposing walls.
 cx=limit(cx,xmin+1.0-back*turn,xmax-1.0-back*turn)
 const zMargin=Math.min(1.35,spanZ*.25)
 const cz=limit(player.z-1.15+leadZ,zmin+zMargin,zmax-zMargin)
 const fraction=limit(Number.isFinite(blend)?blend:1,0,1),follow=fraction>=1?1:reduced?fraction:1-Math.pow(1-fraction,.78)
 view.x+=(cx-view.x)*follow;view.z+=(cz-view.z)*follow
 view.back+=(back-view.back)*follow;view.height+=(eyeHeight-view.height)*follow;view.tilt+=(tilt-view.tilt)*follow
 view.yaw+=(yaw-view.yaw)*follow;view.turnS=sin(view.yaw);view.turnC=cos(view.yaw)
 return true
}
function renderLargeHubCamera(blend){
 if(!renderLargeHubActive()||typeof player==='undefined'||!Number.isFinite(player.x)||!Number.isFinite(player.z)){
  view.yaw=0;view.turnS=0;view.turnC=1;return false
 }
 if(renderLongitudinalHubActive())return renderLongitudinalCamera(blend)
 const [xmin,xmax,zmin,zmax]=bounds,spanX=xmax-xmin,spanZ=zmax-zmin
 const aspect=limit(width/Math.max(1,height),.55,3.0)
 const closer=typeof save!=='undefined'&&save.zoom===1
 // Keep the character and nearby bays large enough to read; the wide
 // view reveals the concourse, it doesn't try to squeeze the whole map.
 const wideBack=limit(12.8+Math.max(0,spanZ-10)*.36+Math.max(0,1.45-aspect)*1.7,13,19)
 const back=wideBack-(closer?2.5:0)
 const eyeHeight=back*(closer?.425:.45)
 const tilt=closer?.29:.255
 const depth=back*cos(tilt)+eyeHeight*sin(tilt)
 const halfWorld=aspect*depth/(2*view.lens)
 const margin=Math.min(spanX/2,Math.max(2,halfWorld*.67))
 // Very modest route look-ahead; never reveal an off-screen endpoint by
 // forcing the player out of frame. Reduced motion uses un-biased follow.
 const reduced=typeof renderReduce!=='undefined'&&!!renderReduce?.matches
 const routeTarget=typeof target!=='undefined'?target:null
 const leadX=!reduced&&Number.isFinite(routeTarget?.x)?limit((routeTarget.x-player.x)*.14,-1.7,1.7):0
 const leadZ=!reduced&&Number.isFinite(routeTarget?.z)?limit((routeTarget.z-player.z)*.08,-.75,.75):0
 // Composition deliberately leaves a little space beside the player rather
 // than centring the nearest control; maintain visibility on narrow screens.
 const bias=Math.min(closer?1.55:2.30,halfWorld*.19)
 const cx=limit(limit(player.x+leadX+bias,xmin+margin,xmax-margin),player.x-halfWorld*.49,player.x+halfWorld*.49)
 const midpoint=(xmin+xmax)/2
 // Restrained yaw from the inset concourse, towards the nearest side wall
 // rather than from outside it. No yaw in the overhead WebGL fallback.
 const yaw=gl?limit(.13-.25*(player.x-midpoint)/(spanX*.5),-.17,.18):0
 const zMargin=Math.min(spanZ/2,1.65)
 const cz=limit(player.z-.85+leadZ,zmin+zMargin,zmax-zMargin)
 const fraction=limit(Number.isFinite(blend)?blend:1,0,1)
 const follow=fraction>=1?1:reduced?fraction:1-Math.pow(1-fraction,.77)
 view.x+=(cx-view.x)*follow;view.z+=(cz-view.z)*follow
 view.back+=(back-view.back)*follow;view.height+=(eyeHeight-view.height)*follow;view.tilt+=(tilt-view.tilt)*follow
 view.yaw+=(yaw-view.yaw)*follow;view.turnS=sin(view.yaw);view.turnC=cos(view.yaw)
 return true
}
function initGPU(){
 if(!gl)return
 function shader(type,src){
  const id=gl.createShader(type)
  gl.shaderSource(id,src);gl.compileShader(id)
  if(!gl.getShaderParameter(id,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(id))
  return id
 }
 program=gl.createProgram()
 gl.attachShader(program,shader(gl.VERTEX_SHADER,`
 attribute vec3 pos;
 attribute vec3 rgb;
 uniform vec3 eye;
 uniform vec4 lens;
 uniform vec2 turn;
 varying lowp vec3 colour;
 varying mediump vec3 world;
 varying mediump float fog;
 void main(){
  vec3 p=pos-eye;
  vec2 horizontal=vec2(p.x*turn.x-p.z*turn.y,p.x*turn.y+p.z*turn.x);
  float depth=-horizontal.y*lens.x-p.y*lens.y;
  // Same horizontal basis, tilt, lens and depth as project()/ground().
  gl_Position=vec4(horizontal.x*lens.z,(p.y*lens.x-horizontal.y*lens.y)*lens.w,1.003*depth-0.301,depth);
  colour=rgb;world=pos;fog=clamp((depth-16.)*.015,0.,.38);
 }`))
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`
 precision mediump float;
 varying lowp vec3 colour;
 varying mediump vec3 world;
 varying mediump float fog;
 uniform vec4 mood;
 uniform vec2 viewport;
 uniform float brightness;
 uniform vec4 contact0;
 uniform vec4 contact1;
 uniform vec4 contact2;
 uniform vec4 ceiling;
 uniform float largeHall;
 uniform float longHall;
 float floorShadow(vec4 contact){
  vec2 delta=world.xz-contact.xy;
  float amount=clamp(1.-dot(delta,delta)*contact.z,0.,1.);
  return amount*amount*contact.w;
 }
 void main(){
  // Broad ambient bounce + soft overhead pools, analytic only. No texture
  // reads, geometry, shadows, extra pass or per-pixel light list.
  float elevation=clamp(world.y*.24,0.,1.);
  float distanceX=abs(world.x);
  float distanceZ=abs(world.z+1.8);
  float broad=clamp(1.-distanceX*.065-distanceZ*mix(.15,.045,longHall),0.,1.);
  // The Junction's soft puddles follow actual baked ceiling-fixture rows.
  // Other rooms retain the broader ambient bounce.
  float spacing=max(ceiling.x,1.);
  float along=mix(world.x,world.z,longHall),cross=mix(world.z,world.x,longHall);
  float lampX=abs(mod(along-ceiling.y+spacing*.5,spacing)-spacing*.5);
  float lampZ=min(abs(cross-ceiling.z),abs(cross-ceiling.w));
  float strip=clamp(1.-lampX*(1.44/spacing)-lampZ*.145,0.,1.);
  float pool=mix(broad,strip,mood.a);
  pool=pool*pool;
  float bright=max(max(colour.r,colour.g),colour.b);
  float energy=clamp((bright-.52)*1.55,0.,.52);
  float shade=mix(.73+.23*elevation+.26*pool,1.02,energy);
  vec3 lit=colour*shade*brightness+mood.rgb*(.022+.085*pool)*(1.-clamp(bright,0.,1.));
  // Warm satin bounce on near-neutral floor surfaces in the grand hall only.
  // This is a diffuse highlight, not a simulated or copied reflection.
  float chroma=bright-min(min(colour.r,colour.g),colour.b);
  float satin=largeHall*(1.-clamp(abs(world.y)*12.,0.,1.))*(1.-clamp(chroma*2.4,0.,1.));
  lit+=mood.rgb*(satin*pool*pool*.075);
  // Three bounded soft grounding shadows on near-floor geometry only,
  // no extra geometry, depth pass or texture sampling.
  if(world.y<.22){
   float contact=max(floorShadow(contact0),max(floorShadow(contact1),floorShadow(contact2)));
   lit*=1.-contact*clamp(1.-world.y/.22,0.,1.);
  }
  vec3 fogTone=mix(vec3(.09,.115,.18)+mood.rgb*.22,vec3(.19,.155,.12)+mood.rgb*.15,largeHall);
  vec2 uv=(gl_FragCoord.xy/viewport)*2.-1.;
  float edge=1.-.095*clamp(dot(uv,uv),0.,1.);
  gl_FragColor=vec4(clamp(mix(lit,fogTone,fog)*edge,0.,1.),1.);
 }`))
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 for(let n of ['pos','rgb'])uniforms[n]=gl.getAttribLocation(program,n)
 for(let n of ['eye','lens','turn','mood','viewport','brightness','contact0','contact1','contact2','ceiling','largeHall','longHall'])uniforms[n]=gl.getUniformLocation(program,n)
 staticBuffer=gl.createBuffer();movingBuffer=gl.createBuffer()
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
 gl.clearColor(.045,.053,.12,1);renderClearLarge=false
}
const colourCache=new Map()
function rgb(col){
 if(!colourCache.has(col)){
  let n=parseInt(col.slice(1),16)
  colourCache.set(col,[(n>>16)/255,((n>>8)&255)/255,(n&255)/255])
 }
 return colourCache.get(col)
}
let vertices=[],labels=[],lights=[],fixedScene,shiftX=0,shiftZ=0
// Reuse one typed buffer for moving geometry. Static rooms are baked on entry.
let stream=new Float32Array(65536),streamSize=0,streaming=false
function vertex(a,col,light){
 if(streaming){
  if(streamSize+6>stream.length){
   const bigger=new Float32Array(stream.length*2)
   bigger.set(stream);stream=bigger
  }
  const v=rgb(col)
  stream[streamSize++]=a[0]+shiftX;stream[streamSize++]=a[1];stream[streamSize++]=a[2]+shiftZ
  stream[streamSize++]=v[0]*light;stream[streamSize++]=v[1]*light;stream[streamSize++]=v[2]*light
  return
 }
 const v=rgb(col)
 vertices.push(a[0]+shiftX,a[1],a[2]+shiftZ,v[0]*light,v[1]*light,v[2]*light)
}
function quad(a,b,d,e,col,light=1,top=col){
 vertex(a,col,light);vertex(b,col,light);vertex(d,top,light)
 vertex(a,col,light);vertex(d,top,light);vertex(e,top,light)
}
function rect(x,y,z,w,h,col,top=col){
 quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],col,1,top)
}
function tile(x,y,z,w,d,col){
 quad([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],col)
}
// The camera stays south of every facade. Back and bottom faces are omitted.
function block(x,y,z,w,h,d,col){
 const l=x-w/2,r=x+w/2,f=z+d/2,b=z-d/2,t=y+h
 rect(x,y,f,w,h,col)
 quad([l,y,b],[l,y,f],[l,t,f],[l,t,b],col,.68)
 quad([r,y,b],[r,y,f],[r,t,f],[r,t,b],col,.82)
 quad([l,t,b],[r,t,b],[r,t,f],[l,t,f],col,1.22)
}
function pillar(x,y,z,r,h,col,n=10,r2=r){
 for(let i=0;i<n;i++){
  let a=i*tau/n,b=(i+1)*tau/n
  let p=[x+r2*cos(a),y+h,z+r2*sin(a)],q=[x+r2*cos(b),y+h,z+r2*sin(b)]
  if(h)quad([x+r*cos(a),y,z+r*sin(a)],[x+r*cos(b),y,z+r*sin(b)],q,p,col,.84+.19*sin(a+.5))
  quad(p,q,[x,y+h,z],[x,y+h,z],col,1.13)
 }
}
function rim(x,y,z,r,w,col,n=32){
 for(let i=0;i<n;i++){
  const a=i*tau/n,b=(i+1)*tau/n
  quad([x+cos(a)*r,y,z+sin(a)*r],[x+cos(b)*r,y,z+sin(b)*r],
   [x+cos(b)*(r+w),y,z+sin(b)*(r+w)],[x+cos(a)*(r+w),y,z+sin(a)*(r+w)],col)
 }
}
function arch(x,y,z,r,w,col,start=0,end=pi,n=18){
 for(let i=0;i<n;i++){
  const a=start+(end-start)*i/n,b=start+(end-start)*(i+1)/n
  quad([x+cos(a)*r,y+sin(a)*r,z],[x+cos(b)*r,y+sin(b)*r,z],
   [x+cos(b)*(r+w),y+sin(b)*(r+w),z],[x+cos(a)*(r+w),y+sin(a)*(r+w),z],col)
 }
}
function light(x,y,z,r,col,alpha=.32){lights.push([x+shiftX,y,z+shiftZ,r,col,alpha])}
function label(x,y,z,str,col,h,w,type='bold'){
 labels.push([x+shiftX,y,z+shiftZ,str,col,h,w,type])
}
function resetMesh(){vertices=[];labels=[];lights=[];shiftX=shiftZ=0}
function bake(){
 resetMesh();if(!(typeof discoveryClubArchitecture==='function'&&discoveryClubArchitecture(area)))architecture()
 if(typeof discoveryPropsGeometry==='function')discoveryPropsGeometry(area)
 fixedScene={data:new Float32Array(vertices),labels,lights}
 if(gl){gl.bindBuffer(gl.ARRAY_BUFFER,staticBuffer);gl.bufferData(gl.ARRAY_BUFFER,fixedScene.data,gl.STATIC_DRAW)}
}
function drawBuffer(buffer,data,moving){
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 if(moving)gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW)
 for(let i=0;i<2;i++){
  let attr=i?uniforms.rgb:uniforms.pos
  gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,3,gl.FLOAT,false,24,i*12)
 }
 gl.drawArrays(gl.TRIANGLES,0,data.length/6)
}
// Only original procedural light atlases; no per-frame allocations or scene
// render targets. Budget keeps additive overlay work predictable on 4GB Android.
const glowAtlas=new Map()
const renderBudget=Object.freeze({drawCalls:2,glowCache:32,lowGlowLimit:24,normalGlowLimit:36,lowMotes:5,normalMotes:8})
const renderLowEnd=typeof navigator==='undefined'||(navigator.deviceMemory||4)<=4||(navigator.hardwareConcurrency||4)<=4
const renderReduce=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null
const renderMoodPreset=Object.freeze({
 8:[.28,.70,.83,1], // station blue/teal overhead fixtures
 9:[.95,.53,.32,0], // warm amber lounge
 10:[.48,.38,.77,0], // dim violet cinema
 11:[.38,.65,.91,0], // blue workshop
 7:[.58,.55,.78,0]
})
const renderDefaultMood=[.52,.56,.75,0]
const renderLargeMood=[.94,.77,.48,1]
let renderClearLarge=false
const renderPhaseTone=Object.freeze({
 morning:[1.06,1.02,.93,1.00],
 day:[.98,1.02,1.04,1.05],
 evening:[1.20,.83,.61,.99],
 night:[.78,.91,1.18,.94],
 neutral:[1,1,1,1]
})
let renderClockStamp=-Infinity,renderClockPhase='neutral',renderClockRef=null
let renderPhaseReads=0
// StationUKClock is supplied by the root. Never assume the device timezone;
// cache expensive Europe/London phase conversion, including backwards clocks.
function renderUKPhase(now=Date.now()){
 const clock=typeof StationUKClock!=='undefined'?StationUKClock:null
 if(!Number.isFinite(now))return 'neutral'
 if(clock!==renderClockRef||now<renderClockStamp||now-renderClockStamp>=45000){
  renderClockRef=clock;renderClockStamp=now;renderClockPhase='neutral'
  if(clock&&typeof clock.phase==='function'){
   try{const p=clock.phase(now);renderPhaseReads++;if(Object.prototype.hasOwnProperty.call(renderPhaseTone,p))renderClockPhase=p}catch{}
  }
 }
 return renderClockPhase
}
const renderMoodOut=[0,0,0,0,1]
let renderMoodArea=null,renderMoodPhase='',renderMoodLarge=false
function renderRoomLighting(a,now=Date.now()){
 const key=renderUKPhase(now),large=a===8&&renderLargeHubActive()
 if(a!==renderMoodArea||key!==renderMoodPhase||large!==renderMoodLarge){
  const base=large?renderLargeMood:renderMoodPreset[a]||renderDefaultMood,phase=renderPhaseTone[key]
  renderMoodOut[0]=Math.min(1,base[0]*phase[0]);renderMoodOut[1]=Math.min(1,base[1]*phase[1])
  renderMoodOut[2]=Math.min(1,base[2]*phase[2]);renderMoodOut[3]=base[3];renderMoodOut[4]=phase[3]
  renderMoodArea=a;renderMoodPhase=key;renderMoodLarge=large
 }
 return renderMoodOut
}
// Cache a compact lighting pattern per actual baked scene. Derive regular
// ceiling rows only from present light metadata; if no row is confidently
// regular, use diffuse ambient instead of inventing fictitious fixtures.
// No mesh/bake hook changes, scene scans or lists per rendered frame.
let renderCeilingScene=null,renderCeilingArea=null
const renderCeiling={values:[3,0,-1.8,-1.8],active:1,rows:0,axis:'x'}
function renderCeilingPattern(){
 if(renderCeilingScene===fixedScene&&renderCeilingArea===area)return renderCeiling
 renderCeilingScene=fixedScene;renderCeilingArea=area
 const longitudinal=renderLongitudinalHubActive()
 renderCeiling.values.splice(0,4,3,0,-1.8,-1.8);renderCeiling.active=0;renderCeiling.rows=0;renderCeiling.axis=longitudinal?'z':'x'
 if(area!==8||!Array.isArray(fixedScene?.lights))return renderCeiling
 const groups=[]
 for(const light of fixedScene.lights){
  const [x,y,z,r]=light
  if(![x,y,z,r].every(Number.isFinite)||y<4.45||r<.6)continue
  const along=longitudinal?z:x,cross=longitudinal?x:z
  let group=groups.find(g=>Math.abs(y-g.y)<.16&&Math.abs(cross-g.z)<.16)
  if(!group){group={y,z:cross,xs:[]};groups.push(group)}
  group.xs.push(along)
 }
 for(const g of groups){
  g.xs.sort((a,b)=>a-b)
  const dx=g.xs.slice(1).map((x,i)=>x-g.xs[i])
  if(dx.length<2||dx.some(d=>d<1.0||d>8.0))continue
  const step=dx.reduce((a,b)=>a+b,0)/dx.length
  if(dx.some(d=>Math.abs(d-step)>.16))continue
  g.step=step
 }
 const rows=groups.filter(g=>g.step).sort((a,b)=>b.xs.length-a.xs.length||b.y-a.y)
 if(!rows.length)return renderCeiling
 const a=rows[0],origin=a.xs[0]
 const b=rows.find(g=>g!==a&&Math.abs(g.step-a.step)<.16&&Math.abs(g.z-a.z)>.35&&
  Math.abs((g.xs[0]-origin)-Math.round((g.xs[0]-origin)/a.step)*a.step)<.18)
 renderCeiling.values.splice(0,4,a.step,origin,a.z,b?b.z:a.z)
 renderCeiling.active=1;renderCeiling.rows=b?2:1
 return renderCeiling
}
const renderContact=new Float32Array(12)
function renderContactPoints(){
 renderContact.fill(0)
 // Low end and full mode both cap to player + two nearest residents. No
 // actor state changes; no sorting or new vectors per frame.
 if(typeof player==='undefined'||!Number.isFinite(player.x)||!Number.isFinite(player.z))return renderContact
 renderContact[0]=player.x;renderContact[1]=player.z;renderContact[2]=1.75;renderContact[3]=.34
 let a1=null,a2=null,d1=Infinity,d2=Infinity
 if(typeof actors!=='undefined')for(const a of actors){
  if(!Number.isFinite(a.x)||!Number.isFinite(a.z))continue
  const dx=a.x-player.x,dz=a.z-player.z,d=dx*dx+dz*dz
  if(d<d1){a2=a1;d2=d1;a1=a;d1=d}
  else if(d<d2){a2=a;d2=d}
 }
 if(a1){renderContact[4]=a1.x;renderContact[5]=a1.z;renderContact[6]=1.9;renderContact[7]=.27}
 if(a2){renderContact[8]=a2.x;renderContact[9]=a2.z;renderContact[10]=1.9;renderContact[11]=.27}
 return renderContact
}
let frameGlows=0,frameMotes=0
function renderAtmosphere(when){
 frameMotes=0
 // A few barely visible motes in real room space. Reduced-motion means no
 // motes/pulsing. Render budget is fixed, irrespective of room or cabinet count.
 if(renderReduce?.matches||!Number.isFinite(when)||typeof area==='undefined'||area<8||area>11||typeof dlg!=='undefined'&&dlg.open)return
 const n=renderLowEnd?renderBudget.lowMotes:renderBudget.normalMotes
 const accent=area===9||renderLargeHubActive()?'#ffdaac':area===10?'#d6c2ff':'#c1f5ff'
 pen.save();pen.fillStyle=accent
 for(let i=0;i<n;i++){
  const phase=when*.21+i*2.13;
  const x=(i-(n-1)*.5)*2.02+sin(phase)*.23
  const y=1.15+(i%4)*.66+sin(phase*.8+i)*.20
  const z=-2.58+(i%3)*.77+cos(phase*.7)*.19
  const [u,v,k]=project(x,y,z)
  if(k<=0||u<0||u>width||v<0||v>height)continue
  const radius=Math.max(.55*ratio,Math.min(1.5*ratio,k*.018))
  pen.globalAlpha=.08+.055*(1+sin(phase*.55+i))*.5
  pen.fillRect(u-radius*.5,v-radius*.5,radius,radius);frameMotes++
 }
 pen.restore()
}
function renderAtmosphereStats(){
 return {drawCalls:gl?renderBudget.drawCalls:0,glows:frameGlows,motes:frameMotes,glowCache:glowAtlas.size,lowEnd:renderLowEnd,reducedMotion:!!renderReduce?.matches,phase:renderClockPhase,phaseReads:renderPhaseReads,contacts:renderContact[3]>0?1+(renderContact[7]>0?1:0)+(renderContact[11]>0?1:0):0}
}
function haze(x,y,r,col,a){
 if(!glowAtlas.has(col)){
  if(glowAtlas.size>=renderBudget.glowCache)glowAtlas.delete(glowAtlas.keys().next().value)
  const e=document.createElement('canvas');e.width=e.height=96
  const p=e.getContext('2d'),g=p.createRadialGradient(48,48,0,48,48,48)
  g.addColorStop(0,col);g.addColorStop(.4,col+'59');g.addColorStop(1,col+'00')
  p.fillStyle=g;p.fillRect(0,0,96,96);glowAtlas.set(col,e)
 }
 pen.globalAlpha=a;pen.drawImage(glowAtlas.get(col),x-r,y-r,r*2,r*2);pen.globalAlpha=1
}
function overlay(data){
 pen.globalCompositeOperation='lighter'
 for(let [x,y,z,r,col,a] of data.lights){
  const [u,v,k]=project(x,y,z),sz=r*k
  const cap=renderLowEnd?renderBudget.lowGlowLimit:renderBudget.normalGlowLimit
  if(frameGlows<cap&&k>0&&u>-sz&&u<width+sz&&v>-sz&&v<height+sz){
   // Slow, very shallow integrated glow breath (never flicker).
   const t0=typeof t==='number'&&Number.isFinite(t)?t:0
   const alpha=renderReduce?.matches?a:a*(.97+.03*sin(t0*.65+x*.31+z*.2))
   haze(u,v,sz,col,alpha);frameGlows++
  }
 }
 pen.globalCompositeOperation='source-over';pen.textAlign='center';pen.textBaseline='middle'
 for(let [x,y,z,str,col,h,w,type] of data.labels){
  const [u,v,k]=project(x,y,z)
  if(k<=0||u<-k*w||u>width+k*w||v<0||v>height)continue
  pen.font=type+' '+Math.max(1,Math.round(k*h))+'px sans-serif'
  pen.fillStyle=col;pen.fillText(str,u,v,w*k)
 }
}
function render(){
 pen.clearRect(0,0,width,height);frameGlows=0;frameMotes=0
 if(!gl){planFallback();return}
 resetMesh();streamSize=0;streaming=true;movingParts();if(typeof drawGTALounge==='function')drawGTALounge();streaming=false
 const large=renderLargeHubActive()
 if(large!==renderClearLarge){
  renderClearLarge=large
  if(large)gl.clearColor(.067,.055,.042,1)
  else gl.clearColor(.045,.053,.12,1)
 }
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.uniform1f(uniforms.largeHall,large?1:0)
 gl.uniform1f(uniforms.longHall,renderLongitudinalHubActive()?1:0)
 const k=view
 gl.uniform3f(uniforms.eye,k.x+k.back*k.turnS,k.height,k.z+k.back*k.turnC)
 gl.uniform2f(uniforms.turn,k.turnC,k.turnS)
 gl.uniform4f(uniforms.lens,cos(k.tilt),sin(k.tilt),2*k.lens*height/width,2*k.lens)
 const mood=renderRoomLighting(typeof area==='undefined'?7:area)
 const fixture=renderCeilingPattern(),lc=fixture.values
 gl.uniform4f(uniforms.ceiling,lc[0],lc[1],lc[2],lc[3])
 gl.uniform4f(uniforms.mood,mood[0],mood[1],mood[2],mood[3]*fixture.active)
 gl.uniform1f(uniforms.brightness,mood[4])
 const contact=renderContactPoints()
 gl.uniform4f(uniforms.contact0,contact[0],contact[1],contact[2],contact[3])
 gl.uniform4f(uniforms.contact1,contact[4],contact[5],contact[6],contact[7])
 gl.uniform4f(uniforms.contact2,contact[8],contact[9],contact[10],contact[11])
 gl.uniform2f(uniforms.viewport,Math.max(1,width),Math.max(1,height))
 drawBuffer(staticBuffer,fixedScene.data,false)
 drawBuffer(movingBuffer,stream.subarray(0,streamSize),true)
 renderAtmosphere(typeof t==='number'?t:0)
 overlay(fixedScene);overlay({labels,lights})
 drawSprites()
 if(typeof drawGuestWorld==='function')drawGuestWorld()
}
screen.addEventListener('webglcontextlost',e=>e.preventDefault())
screen.addEventListener('webglcontextrestored',()=>{initGPU();bake()})
size();initGPU()

