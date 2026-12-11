"use client";
import {FormEvent,useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
export default function ResetPasswordPage(){
 const [password,setPassword]=useState("");const [message,setMessage]=useState("");const [busy,setBusy]=useState(false);const router=useRouter();
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setMessage("");try{const r=await fetch("/api/auth/password",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({password})});const d=await r.json();if(!r.ok)throw new Error(d.error);setMessage("Password updated. You can continue to your dashboard.");setTimeout(()=>router.replace("/"),900);}catch(err){setMessage(err instanceof Error?err.message:"Unable to update password.");}finally{setBusy(false);}}
 return <main className="auth-page"><section className="auth-card"><div className="brand auth-brand"><span className="brand-mark">N</span><span>NEXORA</span></div><span className="auth-eyebrow">ACCOUNT RECOVERY</span><h1>Choose a new password.</h1><form className="auth-form" onSubmit={submit}><label>New password<input type="password" autoComplete="new-password" minLength={10} maxLength={128} required value={password} onChange={e=>setPassword(e.target.value)}/></label>{message&&<p className="auth-success" role="status">{message}</p>}<button className="auth-submit" disabled={busy}>{busy?"Updating…":"Update password"}</button></form><p className="auth-links"><Link href="/sign-in">Back to sign in</Link></p></section></main>;
}
