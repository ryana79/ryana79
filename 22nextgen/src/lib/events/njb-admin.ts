import "server-only";
import { createClient } from "@/lib/supabase/server";

export const columns = ["id","division_name","athlete","grade","position","shirt","guardian","email","phone","waiver_accepted","media","created_at","paid_at","cents","session_id"] as const;
type Paid = Record<Exclude<typeof columns[number], "cents"|"media"|"grade"|"waiver_accepted">,string> & {cents:number; media:boolean; grade:number; waiver_accepted:boolean};

export async function paidEntries(live:boolean) {
  const db = await createClient();
  const {data,error} = await db.from("nlb_registrations").select(columns.join(","))
    .eq("live",live).not("paid_at","is",null).order("paid_at",{ascending:false}).limit(750).returns<Paid[]>();
  if (error) throw new Error("Unable to load paid registrations");
  return data;
}
