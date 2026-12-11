import {NextRequest,NextResponse} from "next/server";
import {config,headers} from "@/lib/supabase-rest";
import {saveTokens} from "@/lib/session";
export async function POST(request:NextRequest){
 try{
  const body=await request.json();const access_token=body.access_token;const refresh_token=body.refresh_token;
  if(typeof access_token!=="string"||typeof refresh_token!=="string"||access_token.length>10000||refresh_token.length>10000)return NextResponse.json({error:"Invalid session."},{status:400});
  const c=config();const check=await fetch(`${c.url}/auth/v1/user`,{headers:headers(access_token),cache:"no-store"});
  if(!check.ok)return NextResponse.json({error:"Verification failed."},{status:401});
  await saveTokens({access_token,refresh_token,expires_in:3600});
  return NextResponse.json({ok:true});
 }catch{return NextResponse.json({error:"Unable to establish session."},{status:503});}
}
