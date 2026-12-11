"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function ResetPasswordPage(){
  const router=useRouter();const [password,setPassword]=useState("");const [confirm,setConfirm]=useState("");const [loading,setLoading]=useState(false);const [error,setError]=useState("");
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setError("");
    if(password!==confirm){setError("Your passwords do not match.");return;}
    setLoading(true);
    try{
      const response=await fetch("/api/auth/reset-password",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",cache:"no-store",body:JSON.stringify({password})});
      const result=await response.json().catch(()=>({}));
      if(!response.ok||!result.ok){setError(result.error??"This recovery link is invalid or has expired. Request a new one.");return;}
      router.replace(result.signedOut ? "/sign-in?password=updated" : "/");
    }catch{setError("Your password could not be updated. Please try again.");}finally{setLoading(false);}
  }
  return <main className="auth-page"><section className="auth-card">
    <Link href="/" className="auth-brand"><span className="brand-mark">N</span><span>NEXORA</span></Link>
    <div className="auth-heading"><span className="auth-eyebrow">ACCOUNT RECOVERY</span><h1>Choose a new password</h1><p>Use at least 12 characters.</p></div>
    <form className="auth-form" onSubmit={submit}>
      <label htmlFor="password">New password</label><input id="password" type="password" autoComplete="new-password" minLength={12} maxLength={256} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 12 characters"/>
      <label htmlFor="confirmPassword">Confirm password</label><input id="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={256} required value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="Enter it again"/>
      {error&&<p className="auth-error" role="alert">{error}</p>}<button className="auth-submit" disabled={loading}>{loading?"Updating…":"Update password"}</button>
    </form>
  </section></main>;
}
