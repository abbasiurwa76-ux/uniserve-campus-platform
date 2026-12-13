import {useEffect,useState} from 'react'
import QR from 'qrcode'
export default function Ticket({item,user,onClose}){
const [src,setSrc]=useState('')
useEffect(()=>{QR.toDataURL(`UNISERVE|${item.id}|${user.name}`,{width:240,margin:1}).then(setSrc)},[item,user])
return <div className="modal" onClick={onClose}><div className="panel" style={{textAlign:'center'}}><h2>{item.title}</h2>{src&&<img src={src} alt="Ticket QR code"/>}<p>{user.name}</p><p className="hint">Show this at the entrance. Tap anywhere to close.</p></div></div>}
