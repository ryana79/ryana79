import { signed,settle } from "@/lib/events/njb-server";

export async function POST(req:Request) {
  const secret = process.env.NJB_WEBHOOK_SECRET;
  if (!secret?.startsWith("whsec_")) return new Response(null,{status:503});
  const raw = await req.text();
  if (!signed(raw,req.headers.get("stripe-signature")||"",secret)) return new Response(null,{status:400});
  try {
    const {type,data} = JSON.parse(raw);
    if (["checkout.session.completed","checkout.session.expired"].includes(type) && data.object.metadata?.njb)
      await settle(type,data.object);
    return new Response(null,{status:204});
  } catch { return new Response(null,{status:500}); }
}
