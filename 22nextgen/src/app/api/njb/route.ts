import { createHmac } from "node:crypto";
import { config,checkout } from "@/lib/events/njb-server";
import { registration } from "@/lib/events/njb-form";
import { createServiceClient } from "@/lib/supabase/admin";
import { siteUrl } from "@/lib/env";

const reply = (body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
export async function GET() {
  try {
    const cfg = config();
    if (!cfg) return reply(null);
    const {live,waiver,version} = cfg;
    const {data,error} = await createServiceClient().rpc("nlb_inventory",{p_live:live});
    if (error || data?.length!==5) throw new Error();
    const divisions = cfg.divisions.map((d,i)=>({
      ...d,division:i+1,remaining:data[i].remaining,early:data[i].early
    }));
    return reply({live,waiver,version,divisions});
  } catch { return reply(null,503); }
}

export async function POST(req:Request) {
  if (req.headers.get("origin")!==siteUrl || req.headers.get("content-type")!=="application/json") return reply(null,403);
  if (Number(req.headers.get("content-length"))>4096) return reply(null,413);
  try {
    const cfg = config();
    if (!cfg) return reply(null,503);
    const parsed = registration.safeParse(await req.json());
    if (!parsed.success) return reply(null,400);
    const form = parsed.data;
    const group = cfg.divisions[form.division-1];
    if (form.version!==cfg.version || !group.grades.includes(form.grade)) return reply(null,409);
    const db = createServiceClient();
    const address = req.headers.get("x-vercel-forwarded-for")?.split(",")[0] || "local";
    const source = createHmac("sha256",cfg.secret).update(address).digest("hex");
    const {data:id,error} = await db.rpc("nlb_reserve",{
      p_live:cfg.live,p_division:form.division,p_quote:form.quote,
      p_form:{...form,source,divisionName:group.name,waiverText:cfg.waiver}
    });
    if (error && error.code!=="23505") throw error;
    if (!id) return reply(null,409);
    try {
      const session = await checkout(id,form.quote,group.name,cfg.key);
      const result = await db.from("nlb_registrations").update({session_id:session.id})
        .eq("id",id).is("session_id",null).select("id").single();
      if (!result.data) throw new Error();
      return reply({url:session.url});
    } catch {
      await db.from("nlb_registrations").delete().eq("id",id).is("session_id",null);
      return reply(null,502);
    }
  } catch { return reply(null,503); }
}
