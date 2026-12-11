import { cookies } from "next/headers";
import { config, headers } from "@/lib/supabase-rest";

type Tokens = {access_token:string;refresh_token:string;expires_in?:number};
const opts = (maxAge:number) => ({httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax" as const,path:"/",maxAge});
export async function saveTokens(tokens:Tokens) {
  const jar=await cookies();
  jar.set("nexora_access",tokens.access_token,opts(tokens.expires_in??3600));
  jar.set("nexora_refresh",tokens.refresh_token,opts(60*60*24*30));
}
export async function clearTokens() {
  const jar=await cookies();
  jar.set("nexora_access","",opts(0));
  jar.set("nexora_refresh","",opts(0));
}
export async function getSession():Promise<{user:{id:string};token:string}|null> {
  const jar=await cookies();
  let token=jar.get("nexora_access")?.value;
  const refresh=jar.get("nexora_refresh")?.value;
  if(!token||!refresh)return null;
  const c=config();
  let response=await fetch(`${c.url}/auth/v1/user`,{headers:headers(token),cache:"no-store"});
  if(response.status===401||response.status===403){
    const renewed=await fetch(`${c.url}/auth/v1/token?grant_type=refresh_token`,{method:"POST",headers:headers(),body:JSON.stringify({refresh_token:refresh}),cache:"no-store"});
    if(!renewed.ok){await clearTokens();return null;}
    const tokens=await renewed.json() as Tokens;
    await saveTokens(tokens); token=tokens.access_token;
    response=await fetch(`${c.url}/auth/v1/user`,{headers:headers(token),cache:"no-store"});
  }
  if(!response.ok)return null;
  const user=await response.json() as {id:string};
  return {user,token};
}
