import {useApp} from '../store'
export default function Audit(){const {s,user}=useApp()
if(user.role!=='admin')return <p className="empty">Only administrators can view the audit log.</p>
return <div><h1>🧾 Audit log</h1><div className="panel scroll"><table><thead><tr><th>When</th><th>Who</th><th>Action</th></tr></thead><tbody>{s.audit.map((a,i)=><tr key={i}><td>{new Date(a.at).toLocaleString()}</td><td>{a.by}</td><td>{a.text}</td></tr>)}</tbody></table></div></div>}
