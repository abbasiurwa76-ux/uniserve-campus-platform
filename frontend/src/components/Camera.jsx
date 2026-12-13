import {useRef,useState} from 'react'
const shrink=(src,w=400)=>new Promise(r=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=w;c.height=w*i.height/i.width;c.getContext('2d').drawImage(i,0,0,c.width,c.height);r(c.toDataURL('image/jpeg',.6))};i.src=src})
export default function Camera({onChange}){
const v=useRef(),[on,setOn]=useState(false),[img,setImg]=useState('')
const done=u=>{setImg(u);onChange(u)}
const start=async()=>{try{v.current.srcObject=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});setOn(true)}catch{alert('Camera is blocked or unavailable. Upload a photo instead.')}}
const snap=async()=>{const el=v.current,c=document.createElement('canvas');c.width=el.videoWidth;c.height=el.videoHeight;c.getContext('2d').drawImage(el,0,0);el.srcObject.getTracks().forEach(t=>t.stop());setOn(false);done(await shrink(c.toDataURL()))}
const file=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=async()=>done(await shrink(r.result));r.readAsDataURL(f)}
return <div className="cam"><video ref={v} autoPlay playsInline muted style={{display:on?'block':'none'}}/>{img&&<img src={img} alt="Captured"/>}<div className="row">{on?<button type="button" onClick={snap}>Capture</button>:<button type="button" onClick={start}>📷 Open camera</button>}<input type="file" accept="image/*" onChange={file}/></div></div>}
