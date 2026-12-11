import {NextRequest,NextResponse} from "next/server";
import {adminConfig,config,normalizeUsername,profileForUsername} from "@/lib/supabase-rest";

function appBaseUrl(request:NextRequest){
  const configured=process.env.NEXORA_APP_URL?.trim();
  if(configured){
    const url=new URL(configured);
    if(url.protocol!=="https:")throw new Error("NEXORA_APP_URL must use HTTPS.");
    return url.origin;
  }
  const vercelHost=process.env.VERCEL_URL;
  if(vercelHost)return `https://${vercelHost}`;
  if(process.env.NODE_ENV==="production")throw new Error("A public HTTPS app URL is required.");
  return request.nextUrl.origin;
}

export async function POST(request:NextRequest){
  try{
    const body=await request.json();
    const username=normalizeUsername(body.username);
    const email=typeof body.email==="string"?body.email.trim().toLowerCase():"";
    const password=typeof body.password==="string"?body.password:"";
    const displayName=typeof body.displayName==="string"?body.displayName.trim().slice(0,80):"";
    if(!username||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||password.length<10||password.length>128){
      return NextResponse.json({error:"Enter a valid username, private email and password (at least 10 characters)."}, {status:400});
    }
    adminConfig();
    if(await profileForUsername(username))return NextResponse.json({error:"That username is unavailable."},{status:409});
    const c=config();
    // Email verification uses a manually entered one-time code. This avoids
    // one-time confirmation URLs being consumed by email security scanners before
    // the user opens them.
    const redirectTo=`${appBaseUrl(request)}/confirm-signup`;
    const signupUrl=new URL(`${c.url}/auth/v1/signup`);
    signupUrl.searchParams.set("redirect_to",redirectTo);
    const response=await fetch(signupUrl,{
      method:"POST",
      headers:{apikey:c.publishable,"Content-Type":"application/json"},
      body:JSON.stringify({email,password,data:{username,display_name:displayName||username}}),
      cache:"no-store"
    });
    if(!response.ok){
      const error=await response.json().catch(()=>({}));
      const message=typeof error.msg==="string"?error.msg:typeof error.message==="string"?error.message:"";
      return NextResponse.json({error:message||"Registration failed. Check your details and try again."},{status:response.status===422?400:502});
    }
    return NextResponse.json({message:"We sent a verification code to your private email. Enter it on the next screen to activate your account."},{status:201});
  }catch{
    return NextResponse.json({error:"Registration is temporarily unavailable. Please try again."},{status:503});
  }
}
