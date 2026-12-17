import { assertCapability, ForbiddenError } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { columns, paidEntries } from "@/lib/events/njb-admin";

export async function GET(request: Request) {
  try {
    await assertCapability("registrations.view");
    const test = new URL(request.url).searchParams.get("test")==="1";
    const rows = await paidEntries(!test);
    return new Response(toCsv([...columns], rows), {headers:{
      "Content-Type":"text/csv; charset=utf-8",
      "Content-Disposition":'attachment; filename="nj-loves-ball-'+(test?"test":"paid")+'.csv"',
      "Cache-Control":"private, no-store"
    }});
  } catch (e) {
    return new Response(null,{status:e instanceof ForbiddenError ? 403 : 503});
  }
}
