import {NextResponse} from "next/server";
import {cookies} from "next/headers";
import {clearTokens} from "@/lib/session";
import {config,headers} from "@/lib/supabase-rest";
export async function POST(){
 const jar=await cookies(); const token=jar.get("nexora_access")?.value;
 try{if(token){const c=config();await fetch(`${c.url}/auth/v1/logout`,{method:"POST",headers:headers(token),cache:"no-store"});}}finally{await clearTokens();}
 return NextResponse.json({message:"Signed out."});
}
