import {NextRequest,NextResponse} from "next/server";
import {config,headers} from "@/lib/supabase-rest";

export async function GET(request:NextRequest){
  const tokenHash=request.nextUrl.searchParams.get("token_hash");
  const type=request.nextUrl.searchParams.get("type");
  // Supabase's standard ConfirmationURL verifies the email first, then returns
  // the session in the URL fragment. Fragments are intentionally read in-browser.
  if(!tokenHash||type!=="email"){
    return NextResponse.redirect(new URL("/auth/confirm/complete",request.url));
  }
  try{
    const c=config();
    const response=await fetch(`${c.url}/auth/v1/verify`,{
      method:"POST",headers:headers(),
      body:JSON.stringify({token_hash:tokenHash,type:"email"}),cache:"no-store"
    });
    if(!response.ok)return NextResponse.redirect(new URL("/sign-in?verification=failed",request.url));
    const session=await response.json();
    if(!session.access_token||!session.refresh_token)return NextResponse.redirect(new URL("/sign-in?verification=failed",request.url));
    const destination=NextResponse.redirect(new URL("/",request.url));
    const common={httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax" as const,path:"/"};
    destination.cookies.set("nexora_access",session.access_token,{...common,maxAge:session.expires_in??3600});
    destination.cookies.set("nexora_refresh",session.refresh_token,{...common,maxAge:60*60*24*30});
    return destination;
  }catch{
    return NextResponse.redirect(new URL("/sign-in?verification=failed",request.url));
  }
}
