import Link from "next/link";
import { requireCapability } from "@/lib/auth";
import { paidEntries } from "@/lib/events/njb-admin";
import { AdminPageHeader, DataTable, adminBtn } from "@/components/admin/ui";

export default async function PaidPage({searchParams}:{searchParams:Promise<{test?:string}>}) {
  await requireCapability("registrations.view");
  const test = (await searchParams).test==="1";
  const rows = await paidEntries(!test).catch(()=>null);
  if (!rows) return <p role="alert">Registrations unavailable. Check the NJ Loves Ball database migration.</p>;
  const total = rows.reduce((sum,r)=>sum+r.cents,0)/100;
  const counts = new Map<string,number>();
  for (const r of rows) counts.set(r.division_name,(counts.get(r.division_name)??0)+1);
  return <div className="space-y-5">
    <AdminPageHeader title={"NJ Loves Ball · "+(test?"Test payments":"Paid registrations")}
      description={rows.length+" / 750 paid · $"+total.toLocaleString("en-US")+" gross"}
      actions={<a className={adminBtn.secondary} href={"/api/admin/njb"+(test?"?test=1":"")}>Export private CSV</a>} />
    <Link className={adminBtn.secondary} href={"/admin/registrations/nj-loves-ball"+(test?"":"?test=1")}>{test?"View live payments":"View test payments"}</Link>
    <div className="flex flex-wrap gap-3">{Array.from(counts,([name,count])=><div className="rounded-lg border p-3" key={name}>{name} · {count}/150 paid</div>)}</div>
    <DataTable caption="Paid athletes" rows={rows} empty="No paid registrations yet." columns={[
      {header:"Athlete",cell:r=><>{r.athlete}<br />Grade {r.grade} · {r.position}</>},
      {header:"Division",cell:r=>r.division_name},
      {header:"Shirt",cell:r=>r.shirt},
      {header:"Guardian",cell:r=><>{r.guardian}<br />{r.email}<br />{r.phone}</>},
      {header:"Waiver",cell:r=>r.waiver_accepted?"Accepted":"Missing"},
      {header:"Media",cell:r=>r.media?"Yes":"No"},
      {header:"Paid",cell:r=><>${r.cents/100}<br />{new Date(r.paid_at).toLocaleDateString("en-US",{timeZone:"America/New_York"})}</>}
    ]} />
  </div>;
}
