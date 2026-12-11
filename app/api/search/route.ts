import {NextRequest,NextResponse} from "next/server";
import {getSession} from "@/lib/session";
import {restGet} from "@/lib/supabase-rest";
type Course={id:string;title:string;code:string;description:string};
type Material={id:string;title:string;description:string;course_id:string};
export async function GET(request:NextRequest){
 const session=await getSession();if(!session)return NextResponse.json({error:"Authentication required."},{status:401});
 const q=(request.nextUrl.searchParams.get("q")||"").trim().slice(0,80);
 if(q.length<2)return NextResponse.json({courses:[],materials:[]});
 const safe=q.replace(/[(),.*%_]/g," ").trim();if(!safe)return NextResponse.json({courses:[],materials:[]});
 try{
  const term=encodeURIComponent(`* ${safe} *`).replace(/%20/g,"");
  const [courses,materials]=await Promise.all([
   restGet<Course[]>(`courses?select=id,title,code,description&archived=eq.false&or=(title.ilike.${term},code.ilike.${term},description.ilike.${term})&limit=5`,session.token),
   restGet<Material[]>(`study_materials?select=id,title,description,course_id&or=(title.ilike.${term},description.ilike.${term})&limit=5`,session.token)
  ]);
  return NextResponse.json({courses,materials},{headers:{"Cache-Control":"private, no-store"}});
 }catch{return NextResponse.json({error:"Search is temporarily unavailable."},{status:503});}
}
