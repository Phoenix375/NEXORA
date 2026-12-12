import {NextRequest,NextResponse} from "next/server";
import {config} from "@/lib/supabase-rest";

export async function POST(request:NextRequest){
  try{
    const body=await request.json();
    const email=typeof body.email==="string"?body.email.trim().toLowerCase():"";
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254){
      return NextResponse.json({error:"Enter the valid email address you used to create your account."},{status:400});
    }
    const c=config();
    const response=await fetch(\`\${c.url}/auth/v1/resend\`,{
      method:"POST",
      headers:{apikey:c.publishable,Authorization:\`Bearer \${c.publishable}\`,"Content-Type":"application/json"},
      body:JSON.stringify({type:"signup",email}),
      cache:"no-store"
    });
    if(!response.ok){
      const data=await response.json().catch(()=>({}));
      const detail=typeof data.msg==="string"?data.msg:typeof data.message==="string"?data.message:"";
      const safeMessage=/rate.?limit|too many/i.test(detail)
        ?"Too many requests. Please wait a little before requesting another code."
        :/already confirmed|confirmed/i.test(detail)
          ?"This email is already verified. Try signing in."
          :"We couldn't resend the code. Check the email address and try again.";
      return NextResponse.json({error:safeMessage},{status:response.status===429?429:400});
    }
    return NextResponse.json({message:"A new verification code has been sent. Check your inbox and spam folder."});
  }catch{
    return NextResponse.json({error:"Resending the verification code is temporarily unavailable. Please try again."},{status:503});
  }
}
