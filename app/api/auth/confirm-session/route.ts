import {NextRequest,NextResponse} from "next/server";
import {config,headers} from "@/lib/supabase-rest";
import {saveTokens} from "@/lib/session";

export async function POST(request:NextRequest){
  try{
    const body=await request.json();
    const accessToken=typeof body.access_token==="string"?body.access_token:"";
    const refreshToken=typeof body.refresh_token==="string"?body.refresh_token:"";
    const expiresIn=Number(body.expires_in)||3600;
    if(!accessToken||!refreshToken||accessToken.length>8192||refreshToken.length>8192){
      return NextResponse.json({error:"The confirmation link is incomplete. Request a new email."},{status:400});
    }
    const c=config();
    const verified=await fetch(`${c.url}/auth/v1/user`,{headers:headers(accessToken),cache:"no-store"});
    if(!verified.ok)return NextResponse.json({error:"This confirmation link is invalid or expired. Request a new one."},{status:401});
    const user=await verified.json();
    if(!user.email_confirmed_at)return NextResponse.json({error:"Your email has not been confirmed yet."},{status:403});
    await saveTokens({access_token:accessToken,refresh_token:refreshToken,expires_in:expiresIn});
    return NextResponse.json({ok:true});
  }catch{
    return NextResponse.json({error:"Unable to complete confirmation. Please try again."},{status:503});
  }
}
