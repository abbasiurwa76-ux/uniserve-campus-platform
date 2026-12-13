import {useState} from 'react'
import {useParams,useSearchParams} from 'react-router-dom'
import {useApp} from '../store'
import {MODS} from '../modules'
import Camera from '../components/Camera'
import PayModal from '../components/PayModal'
import Ticket from '../components/Ticket'
const K={IT:'wifi internet computer portal network printer password',Hostel:'hostel mess warden laundry water',Transport:'bus route driver pickup',Maintenance:'broken leak fan light door toilet repair window',Academics:'exam grade marks class teacher course result'}
const classify=t=>{const l=t.toLowerCase();let b='Manual triage',w=[];for(const k in K){const h=K[k].split(' ').filter(x=>l.includes(x));if(h.length>w.length){b=k;w=h}}return{department:b,why:w.join(', ')||'no keywords matched'}}
const words=t=>(t||'').toLowerCase().split(/\W+/).filter(x=>x.length>3)
export default function Module(){
const {key}=useParams(),m=MODS[key],{s,user,add,update}=useApp(),[q]=useSearchParams()
const init=()=>Object.fromEntries(m.fields.map(([n,,t,o])=>[n,t==='select'?o[0]:t==='number'?(n==='fee'?0:10):'']))
const [pay,setPay]=useState(null),[tk,setTk]=useState(null),[f,setF]=useState(init),[open,setOpen]=useState(false),[st,setSt]=useState('')
const list=s.items[key],canMake=m.create.includes(user.role),manage=m.manage.includes(user.role)
const vis=list.filter(i=>(key!=='announcements'||manage||i.audience==='all'||i.audience===user.role)&&(key!=='appointments'||user.role==='admin'||i.by===user.name||i.with===user.name)&&(!st||i.status===st)&&(!q.get('q')||(i.title+i.description).toLowerCase().includes(q.get('q').toLowerCase()))).sort((a,b)=>(b.pinned==='Yes')-(a.pinned==='Yes')||b.at-a.at)
const typed=words(f.title),similar=open&&typed.length?list.filter(i=>(key==='lostfound'?i.kind!==f.kind:true)&&words(i.title).some(w=>typed.includes(w))).slice(0,3):[]
const submit=e=>{e.preventDefault()
if(key==='appointments'){if(list.some(i=>i.with===f.with&&i.when===f.when&&i.status!=='Declined'))return alert('That slot is already booked. Pick another time.')}
let x={...f,status:m.statuses[0],joined:[]}
if(key==='appointments')x.title=`${f.purpose} with ${f.with}`
if(key==='complaints')Object.assign(x,classify(f.title+' '+f.description))
const bc=key==='announcements'||key==='events'||f.kind==='Delay notice'
add(key,x,`Created ${m.title}: ${x.title}`,bc?{to:'all',text:`${m.title}: ${x.title}`}:key==='appointments'?{to:f.with,text:`New appointment request from ${user.name}`}:null)
setF(init());setOpen(false)}
const join=(i,paid)=>{if(key==='events'&&i.fee>0&&!paid)return setPay(i)
const p=key==='lostfound'?prompt('Describe a detail only the owner would know:'):'';if(key==='lostfound'&&!p)return
update(key,i.id,x=>({joined:[...x.joined,{n:user.name,p,paid:!!paid}]}),`${m.join} on ${i.title}`)}
const change=(i,status)=>update(key,i.id,()=>({status}),`${i.title} set to ${status}`,{to:i.by,text:`${i.title}: ${status}`})
return <div>
<div className="head"><h1>{m.icon} {m.title}</h1><div className="row"><select value={st} onChange={e=>setSt(e.target.value)}><option value="">All statuses</option>{m.statuses.map(x=><option key={x}>{x}</option>)}</select>{canMake&&<button className="pri" onClick={()=>setOpen(!open)}>{open?'Close':'+ New'}</button>}</div></div>
{open&&<form className="panel form" onSubmit={submit}>{m.fields.map(([n,l,t,o])=><label key={n}>{l}{t==='select'?<select value={f[n]} onChange={e=>setF({...f,[n]:e.target.value})}>{o.map(x=><option key={x}>{x}</option>)}</select>:t==='textarea'?<textarea rows="3" value={f[n]} onChange={e=>setF({...f,[n]:e.target.value})}/>:t==='camera'?<Camera onChange={u=>setF({...f,[n]:u})}/>:<input required={n!=='room'} type={t} value={f[n]} onChange={e=>setF({...f,[n]:e.target.value})}/>}</label>)}
{similar.length>0&&<div className="hint"><b>{key==='lostfound'?'Possible matches:':'Already reported?'}</b>{similar.map(i=><div key={i.id}>{i.title} <button type="button" onClick={()=>join(i)}>{m.join||'View'}</button></div>)}</div>}
<button className="pri">Submit</button></form>}
{pay&&<PayModal item={pay} onClose={()=>setPay(null)} onPaid={()=>{join(pay,true);setPay(null)}}/>}{tk&&<Ticket item={tk} user={user} onClose={()=>setTk(null)}/>}{vis.length===0&&<p className="empty">Nothing here yet. {canMake?'Use + New to add the first one.':''}</p>}
<div className="grid">{vis.map(i=>{const mine=i.joined.findIndex(j=>j.n===user.name)
return <article key={i.id} className="panel item">
{i.photo&&<img src={i.photo} alt={i.title}/>}
<div className="row between"><h3>{i.pinned==='Yes'&&'📌 '}{i.title}</h3><span className="badge">{i.status}</span></div>
<p>{i.description}</p>
<p className="hint">{[i.kind,i.department&&`Routed to ${i.department} (matched: ${i.why})`,i.location,i.building&&`${i.building} ${i.room||''}`,i.priority&&`Priority ${i.priority}`,i.when&&new Date(i.when).toLocaleString(),i.fee>0&&`Fee PKR ${i.fee}`,i.capacity&&`${Math.min(i.joined.length,i.capacity)}/${i.capacity} seats${i.joined.length>i.capacity?`, ${i.joined.length-i.capacity} waitlisted`:''}`,`by ${i.by}`].filter(Boolean).join(' | ')}</p>
<div className="row">{m.join&&i.by!==user.name&&(mine<0?<button onClick={()=>join(i)}>{m.join}</button>:<span className="badge ok">{key==='events'&&mine>=i.capacity?'Waitlisted':`${m.join} done`}</span>)}{key==='events'&&mine>=0&&mine<i.capacity&&<button onClick={()=>setTk(i)}>🎟️ Ticket</button>}{i.joined.length>0&&key!=='events'&&<span className="hint">{i.joined.length} {key==='lostfound'?'claim(s)':'people'}</span>}
{manage&&<select value={i.status} onChange={e=>change(i,e.target.value)}>{m.statuses.map(x=><option key={x}>{x}</option>)}</select>}</div>
{key==='events'&&manage&&i.joined.map((j,k)=><div key={k} className="row hint">{j.n}{j.paid&&' (paid)'} {j.in?'✅ checked in':<button onClick={()=>update(key,i.id,x=>({joined:x.joined.map((y,z)=>z===k?{...y,in:true}:y)}),`Checked in ${j.n}`)}>Check in</button>}</div>)}{key==='lostfound'&&manage&&i.joined.map((j,k)=><p key={k} className="hint">Claim by {j.n}: {j.p}</p>)}
{key==='complaints'&&i.status==='Resolved'&&i.by===user.name&&(i.rating?<p>Your rating: {'⭐'.repeat(i.rating)}</p>:<div className="row">Rate: {[1,2,3,4,5].map(r=><button key={r} onClick={()=>update(key,i.id,()=>({rating:r}),`Rated ${i.title} ${r}/5`)}>{r}⭐</button>)}</div>)}
</article>})}</div></div>}
