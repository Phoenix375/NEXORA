import {NextRequest,NextResponse} from "next/server";
import {cookies} from "next/headers";
import {createHash,randomBytes} from "node:crypto";
import {authUser,config,normalizeUsername,profileForUsername} from "@/lib/supabase-rest";
export async function POST(request:NextRequest){
 const result={message:"If the account can be recovered, a reset link will be sent to its verified private email."};
 try{
  const body=await request.json();const username=normalizeUsername(body.username);if(!username)return NextResponse.json(result);
  const profile=await profileForUsername(username);if(!profile)return NextResponse.json(result);
  const user=await authUser(profile.id);if(!user?.email||!user.email_confirmed_at)return NextResponse.json(result);
  const c=config();
  const verifier=randomBytes(32).toString("base64url");
  const challenge=createHash("sha256").update(verifier).digest("base64url");
  const jar=await cookies();
  jar.set("nexora_pkce",verifier,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/auth/callback",maxAge:600});
  const redirect=`${c.url}/auth/v1/recover?redirect_to=${encodeURIComponent(`${new URL(request.url).origin}/auth/callback?next=/reset-password`)}`;
  await fetch(redirect,{method:"POST",headers:{apikey:c.publishable,"Content-Type":"application/json"},body:JSON.stringify({email:user.email,code_challenge:challenge,code_challenge_method:"s256"}),cache:"no-store"});
 }catch{/* Keep the public response indistinguishable for unknown accounts. */}
 return NextResponse.json(result);
}
