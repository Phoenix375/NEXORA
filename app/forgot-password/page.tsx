"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [username,setUsername]=useState(""); const [loading,setLoading]=useState(false); const [sent,setSent]=useState(false); const [error,setError]=useState("");
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setLoading(true);setError("");
    try{
      const response=await fetch("/api/auth/recover",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",cache:"no-store",body:JSON.stringify({username})});
      if(!response.ok) throw new Error();setSent(true);
    }catch{setError("Recovery is temporarily unavailable. Please try again.");}finally{setLoading(false);}
  }
  return <main className="auth-page"><section className="auth-card">
    <Link href="/" className="auth-brand"><span className="brand-mark">N</span><span>NEXORA</span></Link>
    <div className="auth-heading"><span className="auth-eyebrow">ACCOUNT RECOVERY</span><h1>Reset your password</h1><p>Enter your username. We’ll send instructions to the verified recovery email on your account.</p></div>
    {sent?<p className="auth-success" role="status">If an account matches that username, recovery instructions will be sent to its verified email.</p>:<form className="auth-form" onSubmit={submit}>
      <label htmlFor="recoveryUsername">Username</label><input id="recoveryUsername" autoComplete="username" autoCapitalize="none" maxLength={32} required value={username} onChange={e=>setUsername(e.target.value)} placeholder="Enter your username"/>
      {error&&<p className="auth-error" role="alert">{error}</p>}<button className="auth-submit" disabled={loading||!username.trim()}>{loading?"Sending…":"Send recovery link"}</button>
    </form>}
    <p className="auth-switch"><Link href="/sign-in">Back to sign in</Link></p>
  </section></main>;
}
