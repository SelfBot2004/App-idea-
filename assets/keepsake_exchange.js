'use strict'
// One fixed-price, permanent, original shelf ornament. Balance and ownership
// commit in the same existing local station record, never in separate writes.
const StationKeepsakeExchange=(()=>{
 const PRICE=3,KEY='night2',ID='moon-clock-v1'
 const owned=s=>s?.keepsakeExchange===ID
 const valid=s=>!!s&&Number.isSafeInteger(s.coins)&&s.coins>=0&&(s.keepsakeExchange===undefined||owned(s))
 const lifetime=s=>valid(s)?s.coins+(owned(s)?PRICE:0):0
 function exchange(storage,current){
  if(!valid(current))return {error:'Station ticket record unavailable.'}
  if(owned(current))return {error:'Already yours. No tickets taken.'}
  if(current.coins<PRICE)return {error:'Three station tickets are needed.'}
  try{
   const disk=JSON.parse(storage.getItem(KEY)||'null')
   if(!valid(disk)||disk.coins!==current.coins||disk.keepsakeExchange!==current.keepsakeExchange)
    return {error:'Ticket record changed or is not saved. No tickets taken.'}
   const next={...current,coins:current.coins-PRICE,keepsakeExchange:ID}
   storage.setItem(KEY,JSON.stringify(next))
   return {state:next}
  }catch(e){return {error:'Exchange could not be saved. No tickets taken.'}}
 }
 return Object.freeze({PRICE,KEY,ID,owned,valid,lifetime,exchange})
})()
if(typeof module!=='undefined'&&module.exports)module.exports=StationKeepsakeExchange
function keepsakeLifetimeTickets(){return StationKeepsakeExchange.lifetime(save)}
function appendKeepsakeExchange(){
 if(!discoveryAtShelf())return
 const E=StationKeepsakeExchange,card=discoveryCard()
 add('small','KEEPSAKE COUNTER / ONE-TIME EXCHANGE',card)
 add('h3','Moon dial ornament',card)
 add('p','A little brass and midnight-blue dial for the top of your collection shelf. Original station decor only.',card)
 if(E.owned(save)){add('p','Yours · on permanent display. No repeat charge.',card);return}
 add('p',E.PRICE+' earned station tickets · '+(E.valid(save)?save.coins:'Unavailable')+' available. Coat unlocks are unaffected.',card)
 const b=add('button','Exchange 3 tickets',card),current=token
 b.className='go';b.disabled=!E.valid(save)||save.coins<E.PRICE
 b.onclick=()=>{
  if(!dlg.open||token!==current||!document.contains(b)||!discoveryAtShelf())return
  const r=E.exchange(discoveryStorage(),save)
  if(r.error){discoveryStatus(r.error,card);return}
  Object.assign(save,r.state);bake();collectionShelf();note('Moon dial ornament is yours.')
 }
}
function keepsakeExchangeGeometry(){
 if(!StationKeepsakeExchange.owned(save))return
 // Above the existing bookshelf, forward of its back. No new floor collision.
 block(5.5,2.47,-4.75,.91,.095,.35,navy)
 block(5.5,2.565,-4.75,.24,.11,.21,brass)
 arch(5.5,2.96,-4.54,0,.36,brass,0,tau,24)
 arch(5.5,2.96,-4.52,0,.30,'#304b68',0,tau,24)
 arch(5.43,3.0,-4.505,0,.16,'#f4d28e',0,tau,18)
 arch(5.50,3.04,-4.49,0,.13,'#304b68',0,tau,18)
 for(let i=0;i<8;i++)rect(5.5+.255*cos(i*pi/4),2.96+.255*sin(i*pi/4),-4.48,.037,.037,cream)
}
