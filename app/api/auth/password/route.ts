import {NextRequest,NextResponse} from "next/server";
import {getSession} from "@/lib/session";
import {config,headers} from "@/lib/supabase-rest";
export async function PUT(request:NextRequest){
 try{
  const session=await getSession();if(!session)return NextResponse.json({error:"Recovery session expired. Request a new link."},{status:401});
  const body=await request.json();const password=typeof body.password==="string"?body.password:"";
  if(password.length<10||password.length>128)return NextResponse.json({error:"Use a password between 10 and 128 characters."},{status:400});
  const c=config();const response=await fetch(`${c.url}/auth/v1/user`,{method:"PUT",headers:headers(session.token),body:JSON.stringify({password}),cache:"no-store"});
  if(!response.ok)return NextResponse.json({error:"Unable to update password."},{status:400});
  return NextResponse.json({message:"Password updated."});
 }catch{return NextResponse.json({error:"Unable to update password."},{status:503});}
}
