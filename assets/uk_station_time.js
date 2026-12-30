'use strict';
// Station civil time: UK Europe/London, never the phone's selected timezone.
// All schedules still keep absolute epoch timestamps, so clock changes never
// duplicate a scheduled event or alter elapsed animation/audio durations.
const StationUKClock=(()=>{
 const ZONE='Europe/London',DAY=86400000;
 let fmt=null,lastSecond=null,lastParts=null;
 try{fmt=new Intl.DateTimeFormat('en-GB',{timeZone:ZONE,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'})}catch{}
 const pad=n=>String(n).padStart(2,'0');
 const valid=n=>Number.isFinite(n)&&Math.abs(n)<=8640000000000000;
 function parts(now=Date.now()){
  const t=valid(now)?now:0,sec=Math.floor(t/1000);
  if(lastParts&&lastSecond===sec)return lastParts;
  const d=new Date(t);
  if(fmt){
   try{
    const p=Object.fromEntries(fmt.formatToParts(d).filter(x=>x.type!=='literal').map(x=>[x.type,Number(x.value)]));
    if([p.year,p.month,p.day,p.hour,p.minute,p.second].every(Number.isFinite)){
     const local=Date.UTC(p.year,p.month-1,p.day,p.hour%24,p.minute,p.second),delta=Math.round((local-Math.floor(t/1000)*1000)/60000);
     lastSecond=sec;lastParts=Object.freeze({year:p.year,month:p.month,day:p.day,hour:p.hour%24,minute:p.minute,second:p.second,offsetMinutes:delta,uk:true});return lastParts;
    }
   }catch{}
  }
  lastSecond=sec;lastParts=Object.freeze({year:d.getUTCFullYear(),month:d.getUTCMonth()+1,day:d.getUTCDate(),hour:d.getUTCHours(),minute:d.getUTCMinutes(),second:d.getUTCSeconds(),offsetMinutes:0,uk:false});return lastParts;
 }
 function dayKey(now=Date.now()){const p=parts(now);return [p.year,pad(p.month),pad(p.day)].join('-')}
 function dayOrdinal(now=Date.now()){const p=parts(now);return Math.floor(Date.UTC(p.year,p.month-1,p.day)/DAY)}
 function zone(now=Date.now()){const p=parts(now);return p.uk?(p.offsetMinutes===60?'BST':p.offsetMinutes===0?'GMT':'UK'):'UTC'}
 function phase(now=Date.now()){const h=parts(now).hour;return h>=6&&h<12?'morning':h>=12&&h<18?'day':h>=18&&h<23?'evening':'night'}
 function formatTime(now=Date.now(),seconds=false){const p=parts(now);return pad(p.hour)+':'+pad(p.minute)+(seconds?':'+pad(p.second):'')}
 function formatDateTime(now=Date.now()){const p=parts(now);return pad(p.day)+'/'+pad(p.month)+'/'+p.year+' '+pad(p.hour)+':'+pad(p.minute)+' '+zone(now)}
 // Retain the format of the existing pressed-flower key to keep prior UK saves.
 function legacyDate(now=Date.now()){
  const p=parts(now),d=new Date(Date.UTC(p.year,p.month-1,p.day));
  return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getUTCDay()]+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][p.month-1]+' '+pad(p.day)+' '+p.year
 }
 return Object.freeze({ZONE,parts,dayKey,dayOrdinal,zone,phase,formatTime,formatDateTime,legacyDate})
})()
if(typeof module!=='undefined'&&module.exports)module.exports=StationUKClock;
