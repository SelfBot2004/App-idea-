'use strict'
// World space is metres, Y up. The GPU and hit tests use the same camera.
const screen=document.querySelector('#world'),glass=document.querySelector('#glass')
const pen=glass.getContext('2d'),gl=screen.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:false})
const view={x:0,z:0,height:4.7,back:11,tilt:.29,lens:1.04}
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
 const k=view,dy=y-k.height,dz=k.z+k.back-z
 const depth=dz*cos(k.tilt)-dy*sin(k.tilt)
 const scale=height*k.lens/depth
 return [(x-k.x)*scale+width*.5,height*.5-(dy*cos(k.tilt)+dz*sin(k.tilt))*scale,scale,depth]
}
function ground(px,py){
 const k=view,s=sin(k.tilt),c=cos(k.tilt),v=(height*.5-py)/(height*k.lens)
 const depth=k.height/Math.max(.01,s-v*c)
 return [k.x+(px-width*.5)*depth/(height*k.lens),k.z+k.back-(depth-k.height*s)/c]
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
 varying lowp vec3 colour;
 void main(){
  vec3 p=pos-eye;
  float depth=-p.z*lens.x-p.y*lens.y;
  gl_Position=vec4(p.x*lens.z,(p.y*lens.x-p.z*lens.y)*lens.w,1.003*depth-0.301,depth);
  float haze=clamp((depth-17.)*.015,0.,.49);
  colour=mix(rgb,vec3(.37,.29,.59),haze);
 }`))
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`
 precision mediump float;
 varying lowp vec3 colour;
 void main(){gl_FragColor=vec4(colour,1.);}`))
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 for(let n of ['pos','rgb'])uniforms[n]=gl.getAttribLocation(program,n)
 for(let n of ['eye','lens'])uniforms[n]=gl.getUniformLocation(program,n)
 staticBuffer=gl.createBuffer();movingBuffer=gl.createBuffer()
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
 gl.clearColor(.069,.065,.18,1)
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
 resetMesh();architecture()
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
const glowAtlas=new Map()
function haze(x,y,r,col,a){
 if(!glowAtlas.has(col)){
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
  if(k>0&&u>-sz&&u<width+sz&&v>-sz&&v<height+sz)haze(u,v,sz,col,a)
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
 pen.clearRect(0,0,width,height)
 if(!gl){planFallback();return}
 resetMesh();streamSize=0;streaming=true;movingParts();streaming=false
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 const k=view
 gl.uniform3f(uniforms.eye,k.x,k.height,k.z+k.back)
 gl.uniform4f(uniforms.lens,cos(k.tilt),sin(k.tilt),2*k.lens*height/width,2*k.lens)
 drawBuffer(staticBuffer,fixedScene.data,false)
 drawBuffer(movingBuffer,stream.subarray(0,streamSize),true)
 overlay(fixedScene);overlay({labels,lights})
 drawSprites()
 if(typeof drawGuestWorld==='function')drawGuestWorld()
}
screen.addEventListener('webglcontextlost',e=>e.preventDefault())
screen.addEventListener('webglcontextrestored',()=>{initGPU();bake()})
size();initGPU()

