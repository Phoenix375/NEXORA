import {NextRequest,NextResponse} from "next/server";
import {config,headers} from "@/lib/supabase-rest";

function safeNext(value:string|null){
  return value?.startsWith("/")&&!value.startsWith("//")?value:"/sign-in?verification=success";
}

export async function GET(request:NextRequest){
  const tokenHash=request.nextUrl.searchParams.get("token_hash");
  const type=request.nextUrl.searchParams.get("type");
  const next=safeNext(request.nextUrl.searchParams.get("next"));
  const fail=()=>NextResponse.redirect(new URL("/sign-in?verification=failed",request.url));

  if(!tokenHash||type!=="email")return fail();

  try{
    const c=config();
    const response=await fetch(`${c.url}/auth/v1/verify`,{
      method:"POST",
      headers:headers(),
      body:JSON.stringify({token_hash:tokenHash,type:"email"}),
      cache:"no-store",
    });
    if(!response.ok)return fail();

    const session=await response.json();
    if(!session.access_token||!session.refresh_token)return fail();

    const destination=NextResponse.redirect(new URL(next,request.url));
    const common={httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax" as const,path:"/"};
    destination.cookies.set("nexora_access",session.access_token,{...common,maxAge:session.expires_in??3600});
    destination.cookies.set("nexora_refresh",session.refresh_token,{...common,maxAge:60*60*24*30});
    destination.cookies.set("nexora_pkce","",{...common,path:"/auth/callback",maxAge:0});
    return destination;
  }catch{return fail();}
}
