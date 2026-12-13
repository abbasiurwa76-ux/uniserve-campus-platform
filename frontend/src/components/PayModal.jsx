import {useState} from 'react'
const luhn=n=>[...n].reverse().reduce((s,d,i)=>{d=+d;if(i%2){d*=2;if(d>9)d-=9}return s+d},0)%10===0
export default function PayModal({item,onPaid,onClose}){
const [f,setF]=useState({name:'',card:'',exp:'',cvc:''}),[err,setErr]=useState({}),[busy,setBusy]=useState(false),set=k=>e=>setF({...f,[k]:e.target.value})
const pay=e=>{e.preventDefault();const x={},c=f.card.replace(/\s/g,''),m=f.exp.match(/^(\d\d)\/(\d\d)$/)
if(f.name.trim().length<3)x.name='Enter the name on the card.'
if(!/^\d{16}$/.test(c)||!luhn(c))x.card='Enter a valid 16-digit card number.'
if(!m||+m[1]<1||+m[1]>12||new Date(2000+ +m[2],+m[1])<new Date())x.exp='Use a future date as MM/YY.'
if(!/^\d{3}$/.test(f.cvc))x.cvc='CVC is 3 digits.'
setErr(x);if(Object.keys(x).length)return
setBusy(true);setTimeout(onPaid,1200)}
return <div className="modal"><form className="panel form" onSubmit={pay} noValidate><h2>Pay PKR {item.fee} for {item.title}</h2>
{[['name','Name on card'],['card','Card number'],['exp','Expiry (MM/YY)'],['cvc','CVC']].map(([k,l])=><label key={k}>{l}<input value={f[k]} onChange={set(k)}/>{err[k]&&<span className="err">{err[k]}</span>}</label>)}
<div className="row"><button className="pri" disabled={busy}>{busy?'Processing...':`Pay PKR ${item.fee}`}</button><button type="button" onClick={onClose}>Cancel</button></div>
<p className="hint">Demo only. Test card: 4242 4242 4242 4242, any future expiry, any 3-digit CVC. A real gateway is connected through the backend.</p></form></div>}
