import {useState} from 'react'
import {useApp,USERS} from '../store'
const KEY='uniserve-accounts',MAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/,PW=/^(?=.*[A-Za-z])(?=.*\d).{8,}$/
const E={'Ali Raza':'ali@uni.edu','Dr. Sana':'sana@uni.edu','Officer Khan':'khan@uni.edu',Admin:'admin@uni.edu'}
const load=()=>{try{const a=JSON.parse(localStorage.getItem(KEY));if(a)return a}catch{}return USERS.map(u=>({...u,email:E[u.name],password:'Uniserve1'}))}
export default function Login(){
const {login}=useApp(),[reg,setReg]=useState(false),[show,setShow]=useState(false),[err,setErr]=useState({})
const [f,setF]=useState({name:'',email:'',password:'',confirm:'',role:'student'}),set=k=>e=>setF({...f,[k]:e.target.value})
const submit=e=>{e.preventDefault();const x={},acc=load(),mail=f.email.trim().toLowerCase()
if(reg&&f.name.trim().length<3)x.name='Enter your full name (3+ characters).'
if(!MAIL.test(mail))x.email='Enter a valid email like name@uni.edu.'
if(!PW.test(f.password))x.password='Use 8+ characters with at least one letter and one number.'
if(reg&&f.confirm!==f.password)x.confirm='Passwords do not match.'
if(!x.email&&reg&&acc.some(a=>a.email===mail))x.email='An account with this email already exists.'
if(!Object.keys(x).length&&!reg){const u=acc.find(a=>a.email===mail&&a.password===f.password);if(!u)x.form='Wrong email or password.';else return login({name:u.name,role:u.role})}
setErr(x);if(Object.keys(x).length)return
const u={name:f.name.trim(),role:f.role,email:mail,password:f.password};localStorage.setItem(KEY,JSON.stringify([...acc,u]));login({name:u.name,role:u.role})}
const F=(k,l,t='text')=><label>{l}<input type={t==='password'&&show?'text':t} value={f[k]} onChange={set(k)}/>{err[k]&&<span className="err">{err[k]}</span>}</label>
return <main className="login"><form className="panel form" onSubmit={submit} noValidate><h1>UniServe</h1>
<div className="row"><button type="button" className={reg?'':'pri'} onClick={()=>{setReg(false);setErr({})}}>Sign in</button><button type="button" className={reg?'pri':''} onClick={()=>{setReg(true);setErr({})}}>Register</button></div>
{reg&&F('name','Full name')}{F('email','Email')}{F('password','Password','password')}{reg&&F('confirm','Confirm password','password')}
{reg&&<label>I am a<select value={f.role} onChange={set('role')}><option value="student">Student</option><option value="staff">Faculty / staff</option></select></label>}
<label className="row"><input type="checkbox" checked={show} onChange={e=>setShow(e.target.checked)}/>Show password</label>
{err.form&&<span className="err">{err.form}</span>}
<button className="pri">{reg?'Create account':'Sign in'}</button>
<p className="hint">Demo: ali@uni.edu, sana@uni.edu, khan@uni.edu or admin@uni.edu, password Uniserve1. Real JWT login arrives with the backend.</p></form></main>}
