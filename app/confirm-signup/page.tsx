"use client";
import {FormEvent,useState} from "react";
import {useRouter} from "next/navigation";
export default function ConfirmSignupPage(){
 const router=useRouter();
 const [email,setEmail]=useState("");
 const [token,setToken]=useState("");
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setBusy(true);setMessage("");
  try{
   const response=await fetch("/api/auth/verify-email-otp",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,token})});
   const result=await response.json();
   if(!response.ok)throw new Error(result.error||"Verification failed.");
   if(result.ok){router.replace("/");router.refresh();}
   else router.replace("/sign-in?verification=success");
  }catch(error){setMessage(error instanceof Error?error.message:"Unable to verify your email.");}
  finally{setBusy(false);}
 }
 return <main className="auth-page"><section className="auth-card"><div className="brand auth-brand"><span className="brand-mark">N</span><span>NEXORA</span></div><span className="auth-eyebrow">EMAIL VERIFICATION</span><h1>Check your inbox.</h1><p className="auth-intro">Enter the email address you used to create your account and the one-time code in your NEXORA verification email.</p><form className="auth-form" onSubmit={submit}><label>Private email<input type="email" autoComplete="email" value={email} onChange={event=>setEmail(event.target.value)} required/></label><label>Verification code<input inputMode="numeric" autoComplete="one-time-code" value={token} onChange={event=>setToken(event.target.value.replace(/\D/g,"").slice(0,8))} minLength={6} maxLength={8} required/></label>{message&&<p className="auth-error" role="alert">{message}</p>}<button className="auth-submit" disabled={busy}>{busy?"Verifying…":"Verify email"}</button></form><p className="auth-links"><a href="/sign-in">Back to sign in</a></p></section></main>;
}
