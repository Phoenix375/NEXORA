import {NextRequest,NextResponse} from "next/server";
import {adminConfig,config,normalizeUsername,profileForUsername} from "@/lib/supabase-rest";
export async function POST(request:NextRequest){
 try{
  const body=await request.json(); const username=normalizeUsername(body.username);
  const email=typeof body.email==="string"?body.email.trim().toLowerCase():"";
  const password=typeof body.password==="string"?body.password:"";
  const displayName=typeof body.displayName==="string"?body.displayName.trim().slice(0,80):"";
  if(!username||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||password.length<10||password.length>128)
   return NextResponse.json({error:"Enter a valid username, private email and password (at least 10 characters)."},{status:400});
  adminConfig();
  if(await profileForUsername(username))return NextResponse.json({error:"That username is unavailable."},{status:409});
  const c=config(); const redirect=new URL(`${c.url}/auth/v1/signup`);
  redirect.searchParams.set("redirect_to",`${new URL(request.url).origin}/auth/confirm`);
  const response=await fetch(redirect,{method:"POST",headers:{apikey:c.publishable,"Content-Type":"application/json"},body:JSON.stringify({email,password,data:{username,display_name:displayName||username}}),cache:"no-store"});
  if(!response.ok)return NextResponse.json({error:response.status===422?"Unable to create this account. Check the details or try another username.":"Registration is temporarily unavailable."},{status:response.status===422?409:502});
  return NextResponse.json({message:"Check your private email for the verification link before signing in."},{status:201});
 }catch{return NextResponse.json({error:"Registration is temporarily unavailable."},{status:503});}
}
