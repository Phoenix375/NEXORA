"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
export default function ConfirmPage(){
 const router=useRouter();const [message,setMessage]=useState("Confirming your email…");
 useEffect(()=>{
  const hash=window.location.hash.slice(1);const params=new URLSearchParams(hash);
  const access=params.get("access_token");const refresh=params.get("refresh_token");const type=params.get("type");
  if(access&&refresh){
   fetch("/api/auth/session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({access_token:access,refresh_token:refresh})})
    .then(r=>{if(!r.ok)throw new Error();router.replace(type==="recovery"?"/reset-password":"/");})
    .catch(()=>setMessage("We couldn't confirm this session. Please sign in or request a new verification link."));
  }else{
   const query=new URLSearchParams(window.location.search);
   if(query.get("token_hash")){
    fetch(`/auth/confirm/verify?${query.toString()}`).then(r=>{if(!r.ok)throw new Error();const next=query.get("next");router.replace(next?.startsWith("/")&&!next.startsWith("//")?next:"/sign-in?verification=success");}).catch(()=>setMessage("This verification link is invalid or expired."));
   }else setMessage("Your email link did not contain a valid confirmation session.");
  }
 },[router]);
 return <main className="auth-page"><section className="auth-card"><div className="brand auth-brand"><span className="brand-mark">N</span><span>NEXORA</span></div><h1>Account verification</h1><p className="auth-intro" role="status">{message}</p><p className="auth-links"><Link href="/sign-in">Go to sign in</Link></p></section></main>;
}
