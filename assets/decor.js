'use strict'
// Layered floor inlays, venue-specific backdrops and animated details.
function timber(x,z,w,d){
 for(let i=0;i<12;i++)tile(x-w/2+(i+.5)*w/12,.011,z,w/12-.02,d,i%2?'#7a4a47':'#704246')
}
function venueFloor(wall){
 let shade=['#283551','#254951','#774b49','#51293b','#212141','#322949','#404365'][area]
 tile(0,.008,0,17,13,shade)
 if(area===0){
  for(let i=-4;i<=4;i++)for(let j=-3;j<=3;j++)tile(i*2,.011,j*2,1.97,1.97,(i+j)%2?'#405271':'#3b4962')
  for(let s of [-1,1]){
   tile(s*2.6,.014,0,.21,10,cream)
   for(let j=0;j<21;j++)tile(s*2.6,.017,j*.47-4.7,.13,.16,brass)
  }
 }else if(area===1){
  for(let j=0;j<13;j++){
   tile(0,.013,j*.86-5.1,3.75,.82,j%2?'#66706a':'#6d7772')
   for(let s of [-1,1]){
    tile(s*2,.013,j*.86-5.1,.17,.81,brass)
    tile(s*4.2,.014,j*.86-5.1,4.1,.83,'#335456')
   }
  }
  rim(0,.021,-2.15,1.7,.11,cream)
 }else if(area===2){
  for(let x=-8;x<=8;x++)for(let z=-6;z<=6;z++)tile(x,.014,z,.984,.984,(x+z)%2?'#9d685d':'#e1aa80')
  tile(0,.018,.61,5.2,5.32,'#6a273e')
  tile(0,.019,.61,4.98,5.14,brass)
  tile(0,.022,.61,4.88,5.04,'#883d42')
 }else if(area===4){
  for(let i=-8;i<=8;i++)for(let j=-6;j<=6;j++){
   tile(i,.011,j,.97,.97,'#312855')
   if((i+j)%3===0)tile(i,.018,j,.088,.088,[ice,rose,violet][(j+6)%3])
  }
  for(let s of [-1,1]){
   tile(s*4.65,.018,0,.062,12,violet);tile(s*4.45,.018,0,.04,12,ice)
  }
  for(let j=0;j<4;j++)for(let s of [-1,1])tile(s*1.7,.018,1.65-j*.92,.41,.082,rose)
 }else{
  if(area!==5)for(let j=-1;j<=1;j++)timber(j*6,0,6,13)
  let size=area===6?2.8:3.48
  if(area===3){
   pillar(0,.012,.12,size,0,'#68253e',48)
   for(let r of [3.21,3.07,2.07])rim(0,.022,.12,r,.048,brass)
   for(let i=0;i<24;i++)tile(2.86*cos(i*pi/12),.024,.12+2.86*sin(i*pi/12),.155,.155,cream)
  }else if(area===5){
   for(let i=0;i<17;i++)rim(0,.021,0,.46+i*.19,i%4===0?.032:.016,i%4===0?violet:'#79557d')
   pillar(0,.021,0,.91,0,'#b8678a',24);pillar(0,.023,0,.15,0,navy)
  }else{
   tile(0,.017,.6,5.4,5.32,navy)
   for(let i=0;i<14;i++)tile(0,.02,i*.36-1.75,5.16,.344,['#607fa8','#526491','#6f8db8','#4f5987'][i%4])
  }
 }
}
function featureWall(x,col){
 if(area===4){
  rect(x,.61,-5.94,4.65,4.01,navy)
  const pixels=['00100100','01111110','11011011','11111111','01011010','10000001']
  for(let i=0;i<6;i++)for(let j=0;j<8;j++)if(pixels[i][j]==='1')
   rect(x+(j-3.5)*.314,3.91-i*.31,-5.85,.287,.28,x<0?ice:rose)
  light(x,3.33,-5.8,2.2,x<0?sky:rose,.22)
 }else if(area===5){
  for(let j=-4;j<=4;j++){
   block(x+j*.49,.77,-5.82,.44,3.7,.3,j%2?navy:'#4f4062')
   for(let k=0;k<5;k++)rect(x+j*.49,1.04+k*.68,-5.63,.42,.034,'#907796')
  }
  arch(x,3.15,-5.51,.56,.19,brass,0,tau)
  arch(x,3.15,-5.49,.714,.062,cream,0,tau)
  arch(x,3.15,-5.48,.02,.135,rose,0,tau)
 }else if(area===1){
  rect(x,.62,-5.83,4.66,6,'#ee975e','#224d76')
  for(let s=-2;s<=2;s++)rect(x+s*.92,.62,-5.72,.061,6,navy)
  for(let j=0;j<6;j++)rect(x,1+j*.92,-5.7,4.66,.077,navy)
  for(let j=-3;j<=3;j++){
   let len=1.06+.65*sin(j*7)
   rect(x+j*.58,4.1-len,-5.55,.04,len+2,'#236358')
   for(let k=0;k<5;k++)block(x+j*.58+cos(k*pi)*.08,4.1-len+.22*k,-5.48,.22,.19,.1,k%2?'#3d9463':'#78bf6e')
  }
 }else{
  windowBay(x,col)
  if(area===3||area===6){
   for(let s of [-1,1])for(let j=0;j<3;j++){
    let u=x+s*(1.3+j*.19)
    block(u,.39,-5.53,.23,4.03,.19,j%2?navy:area===3?'#9b3655':'#5464a3')
    rect(u,2.01,-5.412,.23,.16,brass)
   }
   block(x,4.36,-5.47,4.13,.11,.14,brass)
  }
  if(area===2){
   for(let j=0;j<12;j++)block(x-1.77+j*.32,3.85,-5.42,.32,.61,.72,j%2?cream:'#d44b46')
  }
  if(area===0){
   arch(x,3.3,-5.55,.63,.12,brass,0,tau)
   arch(x,3.3,-5.52,0,.64,cream,0,tau)
   rect(x,3.3,-5.49,.053,.41,navy);rect(x+.14,3.26,-5.48,.31,.055,navy)
  }
 }
}
function details(){
 if(area===1){
  for(let s of [-1,1]){
   tree(s*6.72,-3.65)
   for(let i=0;i<6;i++){
    let x=s*(3.7+i*.58),z=-3.57+.12*cos(i)
    pillar(x,.38,z,.026,.54,ice,5)
    for(let k=0;k<5;k++)block(x+.119*cos(k*tau/5),.89+.118*sin(k*tau/5),z,.152,.147,.09,[rose,cream,violet][i%3])
    block(x,.9,z+.047,.1,.1,.065,cream)
   }
  }
 }else if(area===2){
  for(let j=-3;j<=3;j++)for(let k=0;k<2;k++)rect(j*.72,.2+k*.32,-1.83,.63,.27,k%2?'#cc7061':'#9c4a42')
  for(let s of [-1,1]){
   block(5.2*s,.917,.25,.128,.31,.13,ice)
   pillar(5.2*s,1.227,.25,.19,.21,cream,8,.104)
   light(5.2*s,1.3,.25,1.15,orange,.33)
  }
 }else if(area===3){
  for(let j=-8;j<=8;j++){
   const h=4.96-.62*Math.abs(sin(j*.38))
   rect(j*.92,h,-4.85,.93,.027,navy)
   rect(j*.92,h-.23,-4.82,.041,.24,brass)
   pillar(j*.92,h-.3,-4.8,.069,.139,j%2?cream:rose,6)
   light(j*.92,h-.25,-4.8,.54,orange,.22)
  }
 }else if(area===6){
  for(let j=0;j<5;j++){
   block(-2.35+j*1.18,1.56,-5.62,.95,1.13,.16,navy)
   rect(-2.35+j*1.18,1.63,-5.52,.83,.97,'#553361',colors[j])
   arch(-2.35+j*1.18,2.18,-5.48,0,.18,cream,0,tau)
  }
  for(let i=0;i<3;i++)block(-5.3,1.01,-1.25+i*.33,3.62,.038,.12,cream)
  for(let i=0;i<Math.min(7,save.visits.length);i++)pillar(-1.29+i*.4,1.21,-3.5,.071,.25,cream,6,.132)
 }
}
function shimmer(){
 if(area<0||area===1){
  for(let i=0;i<34;i++){
   let x=area<0?(-20+16*(i%4)):6.6*(i%2?1:-1)
   let y=3.26-(i*1.23+t*.54)%3.22
   let z=(area<0?-1.72:-3.57)+sin(i*3)*.57+(3.26-y)*.34
   rect(x+sin(i*.77+t)*.76+(3.26-y)*.34,y,z,.077,.048,i%2?rose:cream)
  }
 }
 if(area<0){
  for(let p of places.slice(0,7)){
   let d=Math.min(dist(player,{x:p.x,z:-3.16}),...actors.map(a=>Math.hypot(p.x-a.x,-3.16-a.z)))
   let gap=limit((1.74-d)/1.3,0,1)
   rect(p.x,.08,-4.46,2.1,2.59,'#563553','#ffe6a6')
   for(let s of [-1,1]){
    const w=1.04-gap*.946,x=p.x+s*(1.04-w/2)
    rect(x,.08,-4.44,w,2.59,navy)
    rect(x,.62,-4.421,w*.85,1.82,'#321d39',p.col)
    rect(x-s*w*.39,.92,-4.401,.039,.56,cream)
   }
   if(gap>.12)light(p.x,1.4,-4.36,1.9,cream,gap*.22)
  }
 }
}


// Venue-specific rear architecture, fitted to the existing wall / counter envelopes.
// No new obstacle enters any route. Decorative typography is original; real interaction
// names stay in the existing point layer.
function rearBand(x,y,w,col){
 rect(x,y,-5.43,w,.075,navy);rect(x,y+.078,-5.42,w,.027,col)
}
function framePanel(x,y,w,h,fill,edge=brass){
 block(x,y,-5.37,w,h,.14,navy)
 rect(x,y+.07,-5.286,w-.14,h-.14,fill)
 rect(x,y+.04,-5.276,w-.09,.035,edge)
 rect(x,y+h-.075,-5.276,w-.09,.035,edge)
 for(let s of [-1,1])rect(x+s*(w/2-.06),y+.04,-5.276,.035,h-.085,edge)
}
function venueArchitecture(){
 const col=places[area].col
 // Overhead crossbeam and suspended nameplate surround, all above y4.7.
 // Leave the existing venue name and clickable labels unobscured.
 block(0,4.83,-5.08,16.7,.18,.38,navy)
 rect(0,4.87,-4.875,16.55,.068,col)
 for(let s of [-1,1]){
  block(s*3.62,4.64,-5.10,.22,.37,.47,brass)
  rect(s*3.62,4.67,-4.85,.103,.27,cream)
 }
 rearBand(0,4.54,16.1,col)
 if(area===0){
  // Art-deco train information hall: original geometric departure board headers.
  for(let s of [-1,1]){
   framePanel(s*5.65,1.13,3.68,2.52,'#172946',col)
   for(let j=0;j<4;j++){
    rect(s*5.65,1.28+j*.49,-5.25,3.37,.42,j%2?'#354a60':'#293d55')
    rect(s*5.65-1.37,1.4+j*.49,-5.24,.28,.09,cream)
    rect(s*5.65+.82,1.41+j*.49,-5.22,.72,.073,j===3?rose:col)
    for(let q=0;q<5;q++)rect(s*5.65-.73+q*.29,1.41+j*.49,-5.22,.18,.074,cream)
   }
   label(s*5.65,3.45,-5.24,s<0?'NIGHT SERVICES':'ARRIVAL BOARD',col,.23,3.1,'800')
  }
 }else if(area===1){
  // High conservatory fanlights and stained-glass coloured arch ribs over existing bays.
  for(let s of [-1,1]){
   const x=s*5.7
   for(let j=-2;j<=2;j++){
    const a=x+j*.8
    rect(a,3.8,-5.46,.77,.6,j%2===0?'#427f77':'#3c6882','#b4cf98')
    arch(a,4.39,-5.45,0,.38,'#78a5a0',0,pi,12)
    arch(a,4.39,-5.44,.33,.049,brass,0,pi,12)
    rect(a,3.8,-5.43,.045,.95,navy)
   }
   rearBand(x,3.775,4.36,col)
  }
 }else if(area===2){
  // Café brewing/cup station above the existing counter footprint.
  framePanel(0,1.65,3.55,1.22,'#532b42',cream)
  label(0,2.62,-5.245,'MOON ROAST',cream,.22,2.83,'900')
  for(let j=-3;j<=3;j++){
   const x=j*.43
   rect(x,1.88,-5.23,.19,.27,j%2===0?cream:'#cf8d70')
   arch(x+.115,2.00,-5.215,.09,.035,brass,0,tau,10)
   rect(x,1.83,-5.219,.29,.045,brass)
  }
  for(let s of [-1,1]){
   rearBand(s*5.7,1.1,3.45,cream)
   rect(s*5.7,3.4,-5.23,3.25,.25,navy)
   for(let j=-3;j<=3;j++)rect(s*5.7+j*.45,3.46,-5.21,.18,.075,cream)
  }
 }else if(area===3){
  // Meeting room club crest, brass wall pilasters and tall framed panels.
  for(let s of [-1,1]){
   framePanel(s*5.7,3.0,3.75,.88,'#6f344e',brass)
   arch(s*5.7,3.43,-5.215,0,.34,navy,0,tau,18)
   arch(s*5.7,3.43,-5.20,.28,.052,brass,0,tau,18)
   for(let j=-2;j<=2;j++)rect(s*5.7+j*.13,3.34,-5.19,.063,.18+Math.abs(j)*.07,cream)
   label(s*5.7,3.18,-5.193,s<0?'LISTEN':'TAKE TURNS',cream,.14,2.95,'800')
  }
 }else if(area===4){
  // Original arcade hall wayfinding, pixel mosaic and coloured neon rails.
  for(let s of [-1,1]){
   framePanel(s*5.68,3.08,3.76,.87,'#28223f',col)
   label(s*5.68,3.66,-5.21,s<0?'HIGH SCORES':'SERVICE DESK',s<0?rose:ice,.20,3.3,'900')
   for(let j=-5;j<=5;j++)rect(s*5.68+j*.285,3.25,-5.18,.18,.15,[ice,violet,rose,sky,cream][(j+5)%5])
   if(s>0)label(s*5.68,3.16,-5.17,'CHECK VAULT STATUS',cream,.10,3.1,'750')
  }
 }else if(area===5){
  // Recording studio control-room monitor art and soundproofing trim.
  for(let s of [-1,1]){
   framePanel(s*5.72,3.08,3.75,.87,'#192b45',violet)
   for(let j=0;j<18;j++){
    const h=.1+.38*Math.abs(cos(j*.65)*sin(j*1.08))
    rect(s*5.72-1.46+j*.171,3.24,-5.207,.078,h,j%3===0?cream:col)
   }
   label(s*5.72,3.82,-5.199,s<0?'RECORDING':'MONITOR',cream,.13,3.03,'800')
  }
 }else if(area===6){
  // Flat's original window pelmets and warm art shelf. No new physical furniture.
  for(let s of [-1,1]){
   block(s*5.7,3.7,-5.35,3.8,.16,.35,'#785d85')
   for(let j=0;j<9;j++)block(s*5.7-1.64+j*.41,3.19,-5.25,.22,.5,.13,j%2?'#b9899b':'#956f96')
   rect(s*5.7,3.18,-5.15,3.78,.07,cream)
  }
 }
}
