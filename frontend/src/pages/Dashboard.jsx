import {Link} from 'react-router-dom'
import {useApp} from '../store'
import {MODS} from '../modules'
export default function Dashboard(){
const {s,user,mine}=useApp(),it=s.items,open=k=>it[k].filter(i=>!['Resolved','Done','Returned','Closed','Posted','Approved','Completed','Archived','Open'].includes(i.status)||i.status==='Open').length
const hr=new Date().getHours(),g=hr<12?'Good morning':hr<18?'Good afternoon':'Good evening'
const ev=[...it.events].sort((a,b)=>a.when.localeCompare(b.when))
return <div>
<section className="hero"><h1>{g}, {user.name}</h1><p>You are signed in as {user.role}. Here is what is happening on campus today.</p></section>
<div className="stats">{[['Open complaints',it.complaints.filter(i=>i.status!=='Resolved').length],['Open repairs',it.maintenance.filter(i=>i.status!=='Done').length],['Upcoming events',it.events.length],['Unread alerts',mine.filter(n=>!n.read.includes(user.name)).length]].map(([l,n])=><div className="stat" key={l}><b>{n}</b>{l}</div>)}</div>
<div className="grid">
<section className="panel"><h2>Upcoming events</h2>{ev.map(e=><p key={e.id}><b>{e.title}</b><br/><span className="hint">{new Date(e.when).toLocaleString()}</span></p>)}<Link to="/m/events">All events</Link></section>
<section className="panel"><h2>Latest announcements</h2>{it.announcements.slice(0,3).map(a=><p key={a.id}>{a.pinned==='Yes'&&'📌 '}{a.title}</p>)}<Link to="/m/announcements">All announcements</Link></section>
<section className="panel"><h2>Quick actions</h2><div className="row wrap">{Object.entries(MODS).map(([k,m])=><Link key={k} className="chip" to={`/m/${k}`}>{m.icon} {m.title}</Link>)}</div></section>
<section className="panel"><h2>Recent activity</h2>{s.audit.slice(0,5).map((a,i)=><p key={i} className="hint">{a.by}: {a.text}</p>)}{!s.audit.length&&<p className="hint">No activity yet.</p>}</section></div></div>}
