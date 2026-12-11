import {NextRequest,NextResponse} from "next/server";
import {config,headers} from "@/lib/supabase-rest";
import {saveTokens} from "@/lib/session";
const types=new Set(["signup","email","recovery","invite","magiclink","email_change"]);
export async function GET(request:NextRequest){
 const token_hash=request.nextUrl.searchParams.get("token_hash");const type=request.nextUrl.searchParams.get("type")||"signup";
 if(!token_hash||!types.has(type))return NextResponse.json({error:"Invalid verification."},{status:400});
 try{
  const c=config();const r=await fetch(`${c.url}/auth/v1/verify`,{method:"POST",headers:headers(),body:JSON.stringify({token_hash,type}),cache:"no-store"});
  if(!r.ok)return NextResponse.json({error:"Verification failed."},{status:400});
  const tokens=await r.json();if(tokens.access_token&&tokens.refresh_token)await saveTokens(tokens);
  return NextResponse.json({ok:true});
 }catch{return NextResponse.json({error:"Verification unavailable."},{status:503});}
}
