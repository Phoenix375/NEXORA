import {NextRequest,NextResponse} from "next/server";
import {authUser,config,headers,normalizeUsername,profileForUsername} from "@/lib/supabase-rest";
import {saveTokens} from "@/lib/session";
export async function POST(request:NextRequest){
 try{
  const body=await request.json(); const username=normalizeUsername(body.username);
  const password=typeof body.password==="string"?body.password:"";
  if(!username||!password||password.length>128)return NextResponse.json({error:"Username or password is incorrect, or the email is not verified."},{status:401});
  const profile=await profileForUsername(username);
  if(!profile)return NextResponse.json({error:"Username or password is incorrect, or the email is not verified."},{status:401});
  const user=await authUser(profile.id);
  if(!user?.email||!user.email_confirmed_at)return NextResponse.json({error:"Username or password is incorrect, or the email is not verified."},{status:401});
  const c=config(); const response=await fetch(`${c.url}/auth/v1/token?grant_type=password`,{method:"POST",headers:headers(),body:JSON.stringify({email:user.email,password}),cache:"no-store"});
  if(!response.ok)return NextResponse.json({error:"Username or password is incorrect, or the email is not verified."},{status:401});
  await saveTokens(await response.json());
  return NextResponse.json({message:"Signed in."});
 }catch{return NextResponse.json({error:"Sign-in is temporarily unavailable."},{status:503});}
}
