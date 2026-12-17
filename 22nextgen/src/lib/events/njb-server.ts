import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { siteUrl } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/admin";

export const eventPath = "/events/nj-loves-ball";
const groups = z.array(z.object({
  name:z.string().trim().min(1).max(60),
  grades:z.array(z.number().int().min(2).max(12)).min(1)
})).length(5);

export function config() {
  const key = process.env.NJB_STRIPE_KEY;
  const secret = process.env.NJB_WEBHOOK_SECRET;
  const waiver = process.env.NJB_WAIVER?.trim();
  // Live credentials are deliberately unsupported pending sandbox acceptance.
  if (process.env.NJB_MODE !== "test" || !key?.startsWith("sk_test_") ||
      !secret?.startsWith("whsec_") || !waiver || process.env.VERCEL_ENV === "production") return null;
  const divisions = groups.parse(JSON.parse(process.env.NJB_DIVISIONS || "[]"));
  if (new Set(divisions.map(d=>d.name)).size !== 5) return null;
  const version = createHash("sha256").update(JSON.stringify({divisions,waiver})).digest("hex");
  return {key,secret,waiver,divisions,version,live:false};
}

export async function checkout(id:string, cents:number, division:string, key:string) {
  const url = siteUrl + eventPath;
  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method:"POST", redirect:"error", signal:AbortSignal.timeout(15000),
    headers:{Authorization:"Bearer "+key,"Idempotency-Key":id},
    body:new URLSearchParams({
      mode:"payment","payment_method_types[0]":"card",
      "line_items[0][quantity]":"1","line_items[0][price_data][currency]":"usd",
      "line_items[0][price_data][unit_amount]":String(cents),
      "line_items[0][price_data][product_data][name]":"NJ Loves Ball · "+division,
      "metadata[njb]":id, expires_at:String(Math.floor(Date.now()/1000)+2100),
      success_url:url+"#paid="+id, cancel_url:url+"#cancelled"
    })
  });
  if (!response.ok) throw new Error("Checkout failed");
  return z.object({id:z.string().startsWith("cs_test_"),livemode:z.literal(false),
    url:z.url().startsWith("https://checkout.stripe.com/")}).parse(await response.json());
}

export function signed(raw:string, header:string, secret:string) {
  const fields = header.split(",").map(s=>s.trim());
  const t = fields.find(v=>v.startsWith("t="))?.slice(2);
  if (!t || !/^\d+$/.test(t) || Math.abs(Date.now()/1000-Number(t))>300) return false;
  const digest = createHmac("sha256",secret).update(t+"."+raw).digest();
  return fields.some(v=>/^v1=[a-f0-9]{64}$/.test(v) && timingSafeEqual(digest,Buffer.from(v.slice(3),"hex")));
}

const sessionSchema = z.object({
  id:z.string().startsWith("cs_test_"),metadata:z.object({njb:z.uuid()}),
  mode:z.literal("payment"),livemode:z.literal(false),currency:z.literal("usd"),
  amount_total:z.number().int(),payment_status:z.string(),status:z.string()
});

export async function settle(type:string, object:unknown) {
  const s = sessionSchema.parse(object);
  const db = createServiceClient();
  const match = {id:s.metadata.njb,session_id:s.id,live:s.livemode,cents:s.amount_total};
  if (type==="checkout.session.expired" && s.status==="expired" && s.payment_status==="unpaid") {
    const {error} = await db.from("nlb_registrations").delete().match(match).is("paid_at",null);
    if (error) throw error;
  } else if (type==="checkout.session.completed" && s.status==="complete" && s.payment_status==="paid") {
    const {error,data} = await db.from("nlb_registrations").update({paid_at:new Date().toISOString(),source_hash:null})
      .match(match).is("paid_at",null).select("id");
    if (error) throw error;
    if (!data?.length) {
      const result = await db.from("nlb_registrations").select("paid_at").match(match).single();
      if (!result.data?.paid_at) throw new Error("Payment mismatch");
    }
  }
}
