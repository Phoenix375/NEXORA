"use client";
import {FormEvent,useState} from "react";
import Link from "next/link";
export default function RecoverPage(){
 const [username,setUsername]=useState("");const [message,setMessage]=useState("");const [sent,setSent]=useState(false);const [busy,setBusy]=useState(false);
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);try{const r=await fetch("/api/auth/recovery",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username})});const d=await r.json();setMessage(d.message);setSent(true);}catch{setMessage("If the account can be recovered, a reset link will be sent.");setSent(true);}finally{setBusy(false);}}
 return <main className="auth-page"><section className="auth-card"><div className="brand auth-brand"><span className="brand-mark">N</span><span>NEXORA</span></div><span className="auth-eyebrow">ACCOUNT RECOVERY</span><h1>Reset your password.</h1><p className="auth-intro">Enter your username. If the account can be recovered, a link will be sent to its verified private email.</p>{sent?<p className="auth-success" role="status">{message}</p>:<form className="auth-form" onSubmit={submit}><label>Username<input value={username} onChange={e=>setUsername(e.target.value)} required minLength={3} maxLength={24}/></label><button className="auth-submit" disabled={busy}>{busy?"Sending…":"Send recovery link"}</button></form>}<p className="auth-links"><Link href="/sign-in">Back to sign in</Link></p></section></main>;
}
