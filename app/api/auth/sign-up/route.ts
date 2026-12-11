import {NextRequest,NextResponse} from "next/server";
import {adminConfig,config,normalizeUsername,profileForUsername} from "@/lib/supabase-rest";

function appBaseUrl(request:NextRequest){
  const configured=process.env.NEXORA_APP_URL?.trim();
  if(configured){
    const url=new URL(configured);
    if(url.protocol!=="https:")throw new Error("NEXORA_APP_URL must use HTTPS.");
    return url.origin;
  }
  if(process.env.NODE_ENV==="production")throw new Error("NEXORA_APP_URL is required in production.");
  return request.nextUrl.origin;
}

export async function POST(request:NextRequest){
 try{
  const body=await request.json(); const username=normalizeUsername(body.username);
  const email=typeof body.email==="string"?body.email.trim().toLowerCase():"";
  const password=typeof body.password==="string"?body.password:"";
  const displayName=typeof body.displayName==="string"?body.displayName.trim().slice(0,80):"";
  if(!username||!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)||email.length>254||password.length<10||password.length>128)
   return NextResponse.json({error:"Enter a valid username, private email and password (at least 10 characters)."},{status:400});
  adminConfig();
  if(await profileForUsername(username))return NextResponse.json({error:"That username is unavailable."},{status:409});
  const c=config();
  const redirectTo=`${appBaseUrl(request)}/auth/confirm`;
  const signupUrl=new URL(`${c.url}/auth/v1/signup`);\n  signupUrl.searchParams.set("redirect_to",redirectTo);\n  const response=await fetch(signupUrl,{method:"POST",headers:{apikey:c.publishable,"Content-Type":"application/json"},body:JSON.stringify({email,password,data:{username,display_name:displayName||username}}),cache:"no-store"});
  if(!response.ok){
    const error=await response.json().catch(()=>({}));
    const message=typeof error.msg==="string"?error.msg:typeof error.message==="string"?error.message:"";
    return NextResponse.json({error:response.status===422?"Unable to create this account. Check the details or try another username.":message||"Registration is temporarily unavailable."},{status:response.status===422?409:502});
  }
  // The redirect is supplied separately as an allow-listed redirect target. This flow
  // verifies the email token hash server-side and does not depend on a browser PKCE cookie.
  return NextResponse.json({message:"Check your private email for the verification link before signing in.",redirectTo},{status:201});
 }catch{return NextResponse.json({error:"Registration is temporarily unavailable."},{status:503});}
}
