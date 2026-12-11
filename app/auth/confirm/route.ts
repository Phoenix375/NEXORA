import {NextRequest,NextResponse} from "next/server";
import {config,headers} from "@/lib/supabase-rest";
const types=new Set(["signup","email","recovery","invite","magiclink","email_change"]);
export async function GET(request:NextRequest){
 const tokenHash=request.nextUrl.searchParams.get("token_hash");const type=request.nextUrl.searchParams.get("type")||"signup";
 const next=request.nextUrl.searchParams.get("next");const destination=next?.startsWith("/")&&!next.startsWith("//")?next:"/";
 if(!tokenHash||!types.has(type))return NextResponse.redirect(new URL("/sign-in?verification=invalid",request.url));
 try{
  const c=config();const r=await fetch(`${c.url}/auth/v1/verify`,{method:"POST",headers:headers(),body:JSON.stringify({token_hash:tokenHash,type}),cache:"no-store"});
  if(!r.ok)return NextResponse.redirect(new URL("/sign-in?verification=failed",request.url));
  const tokens=await r.json();const response=NextResponse.redirect(new URL(destination,request.url));
  if(tokens.access_token&&tokens.refresh_token){
   const common={httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax" as const,path:"/"};
   response.cookies.set("nexora_access",tokens.access_token,{...common,maxAge:tokens.expires_in??3600});
   response.cookies.set("nexora_refresh",tokens.refresh_token,{...common,maxAge:60*60*24*30});
  }else return NextResponse.redirect(new URL("/sign-in?verification=success",request.url));
  return response;
 }catch{return NextResponse.redirect(new URL("/sign-in?verification=failed",request.url));}
}
