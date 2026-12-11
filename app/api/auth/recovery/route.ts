import {NextRequest,NextResponse} from "next/server";
import {authUser,config,normalizeUsername,profileForUsername} from "@/lib/supabase-rest";
export async function POST(request:NextRequest){
 const result={message:"If the account can be recovered, a reset link will be sent to its verified private email."};
 try{
  const body=await request.json();const username=normalizeUsername(body.username);if(!username)return NextResponse.json(result);
  const profile=await profileForUsername(username);if(!profile)return NextResponse.json(result);
  const user=await authUser(profile.id);if(!user?.email||!user.email_confirmed_at)return NextResponse.json(result);
  const c=config();const redirect=`${c.url}/auth/v1/recover?redirect_to=${encodeURIComponent(`${new URL(request.url).origin}/auth/confirm?next=/reset-password`)}`;
  await fetch(redirect,{method:"POST",headers:{apikey:c.publishable,"Content-Type":"application/json"},body:JSON.stringify({email:user.email}),cache:"no-store"});
 }catch{/* Keep the public response indistinguishable for unknown accounts. */}
 return NextResponse.json(result);
}
