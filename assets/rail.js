'use strict'
let journey=null
function departureBoard(){
 panel('The Night Express')
 add('p','Pick a stop. Walk through the carriage during the ride, or tap Arrive to skip.')
 for(let [x,name] of [[-16,'West • Winter Garden'],[0,'Central • Bad Company'],[16,'East • Sound Booth']]){
  if(Math.abs(player.x-x)>3)btn(name,()=>board(x))
 }
 btn('Full map',mapMenu)
}
function board(x){
 if(dlg.open)back()
 journey={x,from:player.x,start:Date.now(),duration:Math.abs(player.x-x)>20?21000:13500}
 area=7;player={x:0,z:1.32};halt();release()
 layout();bake();camera(1);populate()
 $('#where').textContent='Night Express'
 $('#leave').hidden=false;$('#leave').textContent='Arrive'
 $('#fade').animate([{opacity:.92},{opacity:0}],{duration:340})
}
function arrive(){
 if(!journey)return
 const destination=journey.x
 travel(-1,destination)
 award('rail'+destination,'Arrived by rail',2)
}
function carriage(){
 rect(0,-12,-27,110,32,'#e77c5c','#392775')
 rect(0,0,-26,110,15,'#955074','#25194c')
 arch(2,3.3,-24,0,1.24,cream,0,tau,26)
 rect(0,1,-7.92,100,.11,navy)
 rect(0,1.17,-7.92,100,.06,cream)
 tile(0,0,0,19,7,navy)
 for(let i=-18;i<=18;i++)tile(i*.5,.005,0,.477,6.77,i%2?'#533847':'#623f48')
 for(let s of [-1,1]){
  tile(0,.012,s*1.43,18.4,.092,cream)
  block(s*8.35,0,0,.57,10,6.7,blue)
  block(s*7.99,.08,0,.14,3.32,2.11,navy)
  block(s*7.9,1.36,0,.06,1.51,1.66,'#5379a4')
 }
 block(0,0,-3.22,17,.96,.31,navy)
 block(0,3.79,-3.22,17,6,.36,'#933853')
 block(0,3.74,-3,17,.06,.13,cream)
 block(0,.92,-3,17,.084,.16,brass)
 for(let x=-8;x<=8;x+=3.2){
  block(x,0,-3.12,.17,4,.35,'#b95056')
  if(x>7)continue
  const u=x+1.6
  block(u,.19,-2.37,2.87,.33,.94,navy)
  block(u,.52,-2.37,2.87,.18,.97,'#ac524d')
  block(u,.7,-2.78,2.87,.73,.18,'#cf7153')
  for(let i=-1;i<=1;i++)rect(u+i*.89,.92,-2.68,.035,.51,cream)
  block(u,4.02,-2.99,1.8,.091,.16,cream)
  light(u,3.99,-2.87,1.4,cream,.26)
 }
 for(let s of [-1,1]){
  pillar(4.8*s,0,-1.68,.051,4.18,cream)
  pillar(4.8*s,.02,-1.68,.14,.07,brass)
 }
 block(0,3.45,-1.32,15.86,.07,.07,brass)
 for(let i=-6;i<=6;i+=2){
  rect(i,3.09,-1.3,.06,.36,brass)
  arch(i,2.96,-1.3,.13,.043,cream,0,tau,12)
 }
 block(0,.017,3.34,18,.15,.4,blue)
}
function movingRail(){
 if(!journey)return
 const f=limit((Date.now()-journey.start)/journey.duration,0,1)
 const offset=Math.sign(journey.x-journey.from)*(f*f*(3-2*f))*98
 for(let j=-5;j<=5;j++){
  let a=j*6-offset%6
  rect(a,0,-8,.25,8,navy);rect(a,3.62,-7.94,.29,.46,orange)
  light(a,3.8,-7.9,1.1,orange,.25)
 }
 for(let j=-20;j<=20;j++){
  let u=offset*.37,a=j*1.6-u%1.6
  let b=.3+((j+40+Math.trunc(u/1.6))%5)*.37
  rect(a,-1,-18,1.63,b+1.55,navy,'#584983')
  for(let k=0;k<3;k++)rect(a-.46+k*.44,b+.19,-17.96,.23,.21,k%2?ice:cream)
 }
 let left=Math.ceil((1-f)*journey.duration/1000)
 label(0,4.4,-2.9,(journey.x<0?'WEST':journey.x>0?'EAST':'CENTRAL')+'    /    '+left+' s',cream,.41,4.7)
}

