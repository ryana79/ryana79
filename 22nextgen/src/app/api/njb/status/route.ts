import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/admin";

export async function POST(req:Request) {
  const id = z.uuid().safeParse(await req.text());
  if (!id.success) return new Response(null,{status:400});
  try {
    const {data,error} = await createServiceClient().from("nlb_registrations").select("paid_at,live").eq("id",id.data).maybeSingle();
    if (error) throw error;
    return Response.json({paid:!!data?.paid_at,test:data?.live===false},{headers:{"Cache-Control":"no-store"}});
  } catch { return new Response(null,{status:503}); }
}
