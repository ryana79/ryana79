import { createHmac,randomUUID } from "node:crypto";
import {afterEach,expect,it,vi} from "vitest";
import {checkout,config,signed} from "@/lib/events/njb-server";
import {registration} from "@/lib/events/njb-form";
import {POST as webhook} from "@/app/api/njb/webhook/route";
import {POST as book} from "@/app/api/njb/route";
import {siteUrl} from "@/lib/env";

const secret="whsec_test";
const id=randomUUID();
const key="sk_test_example";
function configure(){
  vi.stubEnv("NJB_MODE","test");
  vi.stubEnv("NJB_STRIPE_KEY",key);
  vi.stubEnv("VERCEL_ENV","preview");
  vi.stubEnv("NJB_WEBHOOK_SECRET",secret);
  vi.stubEnv("NJB_WAIVER","Sample only");
  vi.stubEnv("NJB_DIVISIONS",JSON.stringify([1,2,3,4,5].map(n=>({name:"Example "+n,grades:[n+1]}))));
}
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
it("fails closed with production, live keys or missing consent copy",()=>{
  configure();
  expect(config()?.live).toBe(false);
  vi.stubEnv("VERCEL_ENV","production");
  expect(config()).toBeNull();
  vi.stubEnv("VERCEL_ENV","preview");
  vi.stubEnv("NJB_STRIPE_KEY","sk_live_sample");
  expect(config()).toBeNull();
  vi.stubEnv("NJB_STRIPE_KEY",key);
  vi.stubEnv("NJB_WAIVER","");
  expect(config()).toBeNull();
});
it("requires a waiver, checks grade and version, and keeps media optional",async()=>{
  configure();
  const data={athlete:"Test Athlete",guardian:"Example Parent",grade:2,email:"test@example.org",
    phone:"5555555555",position:"QB",shirt:"YS",division:1,quote:6500,waiver:true,version:config()!.version};
  expect(registration.parse(data).media).toBe(false);
  expect(registration.safeParse({...data,waiver:false}).success).toBe(false);
  expect(registration.safeParse({...data,quote:10}).success).toBe(false);
  for(const patch of [{grade:8},{version:"x".repeat(64)}]){
    const response=await book(new Request(siteUrl+"/api/njb",{method:"POST",
      headers:{origin:siteUrl,"content-type":"application/json"},body:JSON.stringify({...data,...patch})}));
    expect(response.status).toBe(409);
  }
});
it("uses hosted card checkout with one server-priced item and an opaque reference",async()=>{
  const post=vi.fn().mockResolvedValue(Response.json({url:"https://checkout.stripe.com/c/pay",id:"cs_test_1",livemode:false}));
  vi.stubGlobal("fetch",post);
  await checkout(id,7900,"Example",key);
  const {body,headers}=post.mock.calls[0][1];
  expect(body.get("line_items[0][price_data][unit_amount]")).toBe("7900");
  expect(body.get("metadata[njb]")).toBe(id);
  expect(body.get("payment_method_types[0]")).toBe("card");
  expect(headers["Idempotency-Key"]).toBe(id);
  expect(body.has("customer_email")).toBe(false);
});
it("rejects forged, stale or altered webhook bodies",async()=>{
  configure();
  const raw='{"type":"unrelated"}';
  const signature=(t:number)=>"t="+t+",v1="+createHmac("sha256",secret).update(t+"."+raw).digest("hex");
  const now=Math.floor(Date.now()/1000);
  expect(signed(raw,signature(now-360),secret)).toBe(false);
  expect(signed(raw,signature(now),secret)).toBe(true);
  expect(signed(raw+" ",signature(now),secret)).toBe(false);
  const response=await webhook(new Request(siteUrl,{method:"POST",headers:{"stripe-signature":"invalid"},body:raw}));
  expect(response.status).toBe(400);
});

it("confirms only the signed matching payment, tolerates redelivery and releases only unpaid expirations",async()=>{
  configure();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL","https://db.example.org");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY","example");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY","example");
  let paid:string|null=null;
  let deleted=false;
  vi.stubGlobal("fetch",vi.fn(async(input:string,init:RequestInit)=>{
    const url=new URL(input);
    const filter=url.searchParams;
    const matches=filter.get("session_id")==="eq.cs_test_match" && filter.get("id")==="eq."+id &&
      filter.get("cents")==="eq.6500" && filter.get("live")==="eq.false" && !deleted;
    if(init.method==="GET") return Response.json(matches?{paid_at:paid}:null);
    if(filter.get("paid_at")!=="is.null") throw new Error("Missing payment guard");
    if(!matches || paid) return Response.json([]);
    if(init.method==="DELETE") deleted=true;
    if(init.method==="PATCH") paid=JSON.parse(String(init.body)).paid_at;
    return Response.json([{id}]);
  }));
  async function deliver(expired=false,amount=6500){
    const body=JSON.stringify({type:expired?"checkout.session.expired":"checkout.session.completed",
      data:{object:{id:"cs_test_match",metadata:{njb:id},mode:"payment",livemode:false,
        currency:"usd",amount_total:amount,status:expired?"expired":"complete",payment_status:expired?"unpaid":"paid"}}});
    const t=Math.floor(Date.now()/1000);
    const sig="t="+t+",v1="+createHmac("sha256",secret).update(t+"."+body).digest("hex");
    return (await webhook(new Request(siteUrl,{method:"POST",body,headers:{"stripe-signature":sig}}))).status;
  }
  expect(await deliver(false,7900)).toBe(500);
  expect(paid).toBeNull();
  expect(await deliver()).toBe(204);
  expect(paid).toBeTruthy();
  expect(await deliver()).toBe(204);
  expect(await deliver(true)).toBe(204);
  expect(deleted).toBe(false);
  paid=null;
  expect(await deliver(true)).toBe(204);
  expect(deleted).toBe(true);
});
