"use client";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";

export default function ConfirmCompletePage(){
  const router=useRouter();
  const [message,setMessage]=useState("Verifying your email…");
  useEffect(()=>{
    let active=true;
    async function complete(){
      const hash=new URLSearchParams(window.location.hash.replace(/^#/,""));
      const access_token=hash.get("access_token");
      const refresh_token=hash.get("refresh_token");
      const expires_in=hash.get("expires_in");
      const error=hash.get("error_description");
      if(error){if(active)setMessage("This confirmation link has expired or is invalid. Please request a new one.");return;}
      if(!access_token||!refresh_token){if(active)setMessage("The confirmation link is incomplete. Please request a new email.");return;}
      try{
        const response=await fetch("/api/auth/confirm-session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({access_token,refresh_token,expires_in})});
        const result=await response.json();
        if(!response.ok)throw new Error(result.error||"Unable to verify your email.");
        if(active){setMessage("Email confirmed. Opening your NEXORA workspace…");window.history.replaceState(null,"",window.location.pathname);router.replace("/");}
      }catch(error){
        if(active)setMessage(error instanceof Error?error.message:"Unable to complete confirmation.");
      }
    }
    void complete();
    return ()=>{active=false;};
  },[router]);
  return <main className="auth-page"><section className="auth-card"><div className="brand auth-brand"><span className="brand-mark">N</span><span>NEXORA</span></div><span className="auth-eyebrow">ACCOUNT VERIFICATION</span><h1>Almost there.</h1><p className="auth-intro" role="status">{message}</p><p className="auth-links"><a href="/sign-in">Back to sign in</a></p></section></main>;
}
