import {useState} from 'react'
import {useApp} from '../store'
export default function Calendar(){
const {s,user}=useApp(),[d,setD]=useState(()=>{const n=new Date();return new Date(n.getFullYear(),n.getMonth(),1)})
const ev=[...s.items.events.map(e=>({...e,tag:'🎉'})),...s.items.appointments.filter(a=>user.role==='admin'||a.by===user.name||a.with===user.name).map(a=>({...a,tag:'🗓️'}))].filter(e=>e.when)
const pad=(d.getDay()+6)%7,days=new Date(d.getFullYear(),d.getMonth()+1,0).getDate()
const cells=[...Array(pad).fill(null),...Array.from({length:days},(_,i)=>i+1)]
const on=n=>ev.filter(e=>{const t=new Date(e.when);return t.getFullYear()===d.getFullYear()&&t.getMonth()===d.getMonth()&&t.getDate()===n})
const go=n=>setD(new Date(d.getFullYear(),d.getMonth()+n,1))
return <div><div className="head"><h1>📅 Calendar</h1><div className="row"><button onClick={()=>go(-1)}>&lt;</button><b>{d.toLocaleString('default',{month:'long',year:'numeric'})}</b><button onClick={()=>go(1)}>&gt;</button></div></div>
<div className="cal">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=><b key={x}>{x}</b>)}{cells.map((n,i)=><div key={i} className={n?'day':''}>{n&&<><span>{n}</span>{on(n).map(e=><small key={e.id}>{e.tag} {e.title}</small>)}</>}</div>)}</div></div>}
