"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

export default function SignUpPage() {
  const [displayName,setDisplayName]=useState(""); const [username,setUsername]=useState(""); const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [showPassword,setShowPassword]=useState(false); const [loading,setLoading]=useState(false); const [message,setMessage]=useState(""); const [error,setError]=useState("");
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setLoading(true);setError("");setMessage("");
    try{
      const response=await fetch("/api/auth/sign-up",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",cache:"no-store",body:JSON.stringify({displayName,username,email,password})});
      const result=await response.json().catch(()=>({}));
      if(!response.ok) setError("We couldn't process the registration. Check your details and try again.");
      else {setMessage(result.message??"Check your recovery email for a verification link.");setPassword("");}
    }catch{setError("Registration is temporarily unavailable. Please try again.");}finally{setLoading(false);}
  }
  return <main className="auth-page"><section className="auth-card" aria-labelledby="sign-up-title">
    <Link href="/" className="auth-brand"><span className="brand-mark">N</span><span>NEXORA</span></Link>
    <div className="auth-heading"><span className="auth-eyebrow">GET STARTED</span><h1 id="sign-up-title">Create your account</h1><p>Set up your student learning space.</p></div>
    <form className="auth-form" onSubmit={submit}>
      <label htmlFor="displayName">Display name</label><input id="displayName" autoComplete="name" maxLength={80} required value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="Your name"/>
      <label htmlFor="newUsername">Username</label><input id="newUsername" autoComplete="username" autoCapitalize="none" spellCheck={false} minLength={3} maxLength={32} required value={username} onChange={e=>setUsername(e.target.value)} placeholder="3–32 characters: letters, numbers, underscore"/>
      <label htmlFor="recoveryEmail">Recovery email</label><input id="recoveryEmail" type="email" autoComplete="email" maxLength={254} required value={email} onChange={e=>setEmail(e.target.value)} placeholder="Your private email address"/>
      <p className="auth-hint">Your email stays private. It is used for verification and recovery, not as your public sign-in name.</p>
      <label htmlFor="newPassword">Password</label><div className="auth-password-wrap"><input id="newPassword" type={showPassword?"text":"password"} autoComplete="new-password" minLength={12} maxLength={256} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 12 characters"/><button type="button" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword?"Hide password":"Show password"}>{showPassword?"Hide":"Show"}</button></div>
      {error&&<p className="auth-error" role="alert">{error}</p>}{message&&<p className="auth-success" role="status">{message}</p>}
      <button className="auth-submit" disabled={loading}>{loading?"Creating account…":"Create account"}</button>
    </form>
    <p className="auth-switch">Already have an account? <Link href="/sign-in">Sign in</Link></p>
  </section></main>;
}
