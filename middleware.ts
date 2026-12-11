import {NextRequest,NextResponse} from "next/server";
export function middleware(request:NextRequest){
  const session=Boolean(request.cookies.get("nexora_access")?.value&&request.cookies.get("nexora_refresh")?.value);
  const path=request.nextUrl.pathname;
  if((path==="/sign-in"||path==="/sign-up"||path==="/recover")&&session)return NextResponse.redirect(new URL("/",request.url));
  if(path==="/"&&!session)return NextResponse.redirect(new URL("/sign-in",request.url));
  return NextResponse.next();
}
export const config={matcher:["/","/sign-in","/sign-up","/recover"]};
