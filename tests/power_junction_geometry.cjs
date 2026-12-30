'use strict'
// Authored static junction shell only: synthetic profile metadata, actual baked
// room vertices and original walk grid. No game asset bytes.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const noop=()=>{},el=()=>({style:{setProperty:noop},append:noop,addEventListener:noop,getContext:()=>null,showModal(){this.open=true},close(){this.open=false},animate:noop,replaceChildren:noop});
const env={document:{querySelector:el,createElement:el},window:{},indexedDB:{open:el},innerWidth:920,innerHeight:414,devicePixelRatio:1,requestAnimationFrame:noop,localStorage:{},setTimeout:noop,clearTimeout:noop,console,assert};
vm.createContext(env);for(const a of [...fs.readFileSync('assets/index.html','utf8').matchAll(/src="(\w+\.js)"/g)])vm.runInContext(fs.readFileSync('assets/'+a[1],'utf8'),env);
vm.runInContext(`
let checks=0;const ck=(v,m)=>{assert.ok(v,m);checks++};const results=[];
for(const count of [0,1,4,8]){
 cabinetProfiles=curatedCatalog.filter(g=>g.primary).slice(0,count).map(g=>{const f=g.files[0];return{id:g.id,title:f.title,file:f.name,size:f.size,system:f.system,readable:true,source:'folder',grantRevision:'1'}});
 roms=cabinetProfiles.map(q=>[q.id,q.title]);powerRoms=roms.slice();powerPage=0;travel(8);
 const data=fixedScene.data,triangles=data.length/18;
 ck(data.every(Number.isFinite)&&Number.isInteger(triangles),'finite static triangles');
 ck(triangles<16500&&data.byteLength<1188000,'bounded static geometry');
 ck(fixedScene.lights.length<=40&&fixedScene.labels.length<=48,'bounded lights and labels');
 console.log('walk grid',nav.cells.filter(Boolean).length,'tris',triangles,'labels',fixedScene.labels.length,'lights',fixedScene.lights.length);ck(nav.cells.filter(Boolean).length===2401,'expanded clear grid');
 ck(points.length===14&&bounds.join(',')==='-9,9,-17,17','exact enlarged floor bounds and interaction count');
 ck(points.filter(p=>p.romId).map(p=>p.romId).join(',')===roms.map(r=>r[0]).join(','),'actual linked slot identity unchanged');
 ck(points.filter(p=>Number.isInteger(p.socketSlot)).every((p,i)=>p.x===powerSocketAnchors[i].x&&p.z===powerSocketAnchors[i].z&&p.guestForward.x===powerSocketAnchors[i].guestForward.x&&p.doorFace.length===4),'exact socket anchors');
 let intruders=0;
 for(let i=0;i<data.length;i+=6){
  const x=data[i],y=data[i+1],z=data[i+2];
  if(Math.abs(x)<8.999&&Math.abs(z)<16.999&&y>.45&&y<4.00&&clear(x,z)){if(intruders<3)console.log('intruder',x,y,z);intruders++}
 }
 ck(intruders===0,'new solid scenery never protrudes into unprotected player walk volume');
 ck(powerFurniture.length===10&&powerFurniture.every(f=>!clear(f.x,f.z)),'all benches and planters physically solid');
 for(let z=-16;z<=16;z+=.10)ck(clear(-2,z)&&clear(2,z),'both main longitudinal aisles directly clear');
 for(let z of [-12,-4,4,12])for(let x=-8.2;x<=8.2;x+=.1)ck(clear(x,z),'direct opposed portal approaches clear');
 ck(powerSocketAnchors.slice(0,4).every((a,i)=>a.x===-8.25&&a.z===-12+8*i&&powerSocketAnchors[i+4].x===8.25&&powerSocketAnchors[i+4].z===a.z),'opposing separated door pitch');
 for(let a of Object.values(powerVenueAnchors))ck(points.some(p=>p.x===a.x&&p.z===a.z&&p.doorFace.length===4),'physical venue faces');
 for(const p of points){
  ck(clear(p.x,p.z),'point floor clear');
  ck(route(player,p).length>0,'point reachable in unchanged grid')
 }
 let traffic=0,max=0; for(let ms=0;ms<640000;ms+=250){const poses=powerTrafficAt(ms/1000);max=Math.max(max,poses.length);for(let q of poses){ck(clear(q.x,q.z),'ambient courier path clear');traffic++}}ck(max<=3,'courier cap');results.push({count,traffic,max,triangles,bytes:data.byteLength,labels:fixedScene.labels.length,lights:fixedScene.lights.length,intruders});
}
console.log('NIGHTSHIFT_POWER_JUNCTION_GEOMETRY_PASS',checks,'checks',JSON.stringify(results))
`,env,{timeout:30000});
