import {NextRequest,NextResponse} from "next/server";
import {cookies} from "next/headers";
import {config,headers} from "@/lib/supabase-rest";
export async function GET(request:NextRequest){
 const code=request.nextUrl.searchParams.get("code");
 const next=request.nextUrl.searchParams.get("next");
 const safeNext=next?.startsWith("/")&&!next.startsWith("//")?next:"/sign-in?verification=success";
 const jar=await cookies();const verifier=jar.get("nexora_pkce")?.value;
 if(!code||!verifier)return NextResponse.redirect(new URL("/sign-in?verification=failed",request.url));
 try{
  const c=config();
  const response=await fetch(`${c.url}/auth/v1/token?grant_type=pkce`,{method:"POST",headers:headers(),body:JSON.stringify({auth_code:code,code_verifier:verifier}),cache:"no-store"});
  if(!response.ok)return NextResponse.redirect(new URL("/sign-in?verification=failed",request.url));
  const tokens=await response.json();
  if(!tokens.access_token||!tokens.refresh_token)return NextResponse.redirect(new URL("/sign-in?verification=failed",request.url));
  const destination=NextResponse.redirect(new URL(safeNext,request.url));
  const common={httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax" as const,path:"/"};
  destination.cookies.set("nexora_access",tokens.access_token,{...common,maxAge:tokens.expires_in??3600});
  destination.cookies.set("nexora_refresh",tokens.refresh_token,{...common,maxAge:60*60*24*30});
  destination.cookies.set("nexora_pkce","",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/auth/callback",maxAge:0});
  return destination;
 }catch{return NextResponse.redirect(new URL("/sign-in?verification=failed",request.url));}
}
