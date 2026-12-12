import {NextRequest,NextResponse} from "next/server";
import {config,headers} from "@/lib/supabase-rest";
import {saveTokens} from "@/lib/session";

export async function POST(request:NextRequest){
  try{
    const body=await request.json();
    const email=typeof body.email==="string"?body.email.trim().toLowerCase():"";
    const token=typeof body.token==="string"?body.token.trim().replace(/\s+/g,""):"";
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!/^[0-9]{6,8}$/.test(token)){
      return NextResponse.json({error:"Enter the email address you signed up with and the code from your email."},{status:400});
    }
    const c=config();
    const response=await fetch(`${c.url}/auth/v1/verify`,{
      method:"POST",headers:headers(),
      body:JSON.stringify({email,token,type:"signup"}),cache:"no-store"
    });
    const data=await response.json().catch(()=>({}));
    if(!response.ok){
      const message=typeof data.msg==="string"?data.msg:typeof data.message==="string"?data.message:"";
      return NextResponse.json({error:/expired|invalid/i.test(message)?"That code has expired or was already used. Request a fresh confirmation email.":message||"We couldn't verify that code. Check it and try again."},{status:400});
    }
    if(!data.access_token||!data.refresh_token)return NextResponse.json({error:"Email verified, but a session could not be created. Please sign in."},{status:200});
    const userResponse=await fetch(`${c.url}/auth/v1/user`,{headers:headers(data.access_token),cache:"no-store"});
    if(!userResponse.ok)return NextResponse.json({error:"We couldn't finish signing you in. Please try signing in."},{status:200});
    const user=await userResponse.json();
    if(!user.email_confirmed_at)return NextResponse.json({error:"The email address is not confirmed yet."},{status:400});
    await saveTokens({access_token:data.access_token,refresh_token:data.refresh_token,expires_in:data.expires_in});
    return NextResponse.json({ok:true});
  }catch{
    return NextResponse.json({error:"Email verification is temporarily unavailable. Please try again."},{status:503});
  }
}
