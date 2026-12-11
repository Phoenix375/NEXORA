import {NextResponse} from "next/server";
import {getSession} from "@/lib/session";
import {restGet} from "@/lib/supabase-rest";
type Profile={id:string;username:string|null;display_name:string;avatar_path:string|null;theme:"light"|"dark"|"system";sound_effects_enabled:boolean};
type Course={id:string;title:string;code:string;color:string;updated_at:string};
type Task={id:string;title:string;category:string;due_at:string|null;completed_at:string|null;course_id:string|null};
type Attempt={id:string;title:string;status:string;started_at:string;score:number|null;course_id:string};
export async function GET(){
 try{
  const session=await getSession();if(!session)return NextResponse.json({error:"Authentication required."},{status:401});
  const [profiles,courses,tasks,attempts]=await Promise.all([
   restGet<Profile[]>(`profiles?select=id,username,display_name,avatar_path,theme,sound_effects_enabled&id=eq.${session.user.id}&limit=1`,session.token),
   restGet<Course[]>("courses?select=id,title,code,color,updated_at&archived=eq.false&order=updated_at.desc&limit=6",session.token),
   restGet<Task[]>(`study_tasks?select=id,title,category,due_at,completed_at,course_id&completed_at=is.null&due_at=not.is.null&due_at=gte.${encodeURIComponent(new Date().toISOString())}&order=due_at.asc&limit=30`,session.token),
   restGet<Attempt[]>("assessment_attempts?select=id,title,status,started_at,score,course_id&order=started_at.desc&limit=5",session.token)
  ]);
  const names=new Map(courses.map(c=>[c.id,c.title]));
  return NextResponse.json({profile:profiles[0]??null,courses,deadlines:tasks.map(t=>({...t,course_title:t.course_id?names.get(t.course_id)??"Course task":"Personal task"})),activity:attempts.map(a=>({...a,course_title:names.get(a.course_id)??"Study activity"}))},{headers:{"Cache-Control":"private, no-store"}});
 }catch{return NextResponse.json({error:"Dashboard data is temporarily unavailable."},{status:503});}
}
