"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, LockKeyhole } from "lucide-react";
import { sizes, positions, registration, type Availability } from "@/lib/events/njb-form";
import { NJ_LOVES_BALL_SLUG } from "@/lib/events/nj-loves-ball";
import { EventUpdatesButton } from "./event-updates";
import { btnClass } from "./btn";

export function NjLovesBallRegister() {
  const [info, setInfo] = useState<Availability | null>();
  const [status, setStatus] = useState("");
  const [selected, select] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [refresh, reload] = useState(0);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const hash = location.hash;
    const id = hash.match(/^#paid=([a-f0-9-]{36})$/)?.[1];
    async function update(attempt = 0) {
      if (id) {
        document.getElementById("register")?.scrollIntoView();
        setStatus("Checking payment…");
        try {
          const response = await fetch("/api/njb/status",{method:"POST",body:id});
          const result = await response.json();
          if (stopped) return;
          if (result.paid) {
            setStatus(result.test ? "Test payment confirmed. No event spot booked." : "Payment confirmed. Your athlete is registered for NJ Loves Ball.");
            return;
          }
        } catch { /* A webhook may still be in flight. */ }
        if (stopped) return;
        if (attempt < 15) timer = setTimeout(()=>update(attempt+1),2000);
        else setStatus("Payment hasn’t been confirmed yet. Refresh to check again or contact the team before retrying.");
        return;
      }
      if (hash === "#cancelled" && !attempt) {
        document.getElementById("register")?.scrollIntoView();
        setError("Checkout cancelled. Your temporary hold may take up to 35 minutes to expire.");
      }
      try {
        const response = await fetch("/api/njb",{cache:"no-store"});
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (stopped) return;
        setInfo(data);
        setOffline(false);
        if (!data) return;
      } catch {
        if (stopped) return;
        setOffline(true);
      }
      timer = setTimeout(()=>update(attempt+1),15000);
    }
    void update();
    return () => { stopped=true; clearTimeout(timer); };
  },[refresh]);

  const group = info?.divisions.find(d=>d.division===selected);
  const price = group?.early ? 65 : 79;

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!info || !group || busy || offline) return;
    const values = new FormData(event.currentTarget);
    const parsed = registration.safeParse({
      ...Object.fromEntries(values), division:selected, grade:Number(values.get("grade")),
      waiver:values.has("waiver"), media:values.has("media"), version:info.version, quote:price*100
    });
    if (!parsed.success) {
      setError("Check the names, email and 10-digit phone number, then try again.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/njb",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(parsed.data)});
      if (response.ok) {
        location.assign((await response.json()).url);
        return;
      }
      if (response.status===409) {
        setError("Check current pricing and availability. If you already started checkout, your spot may still be held.");
        reload(n=>n+1);
      } else throw new Error();
    } catch {
      setError("We couldn’t open checkout. Please try again shortly.");
    }
    setBusy(false);
  }

  if (status) return <p role="status" className="flex items-center gap-3 text-lg font-semibold"><CheckCircle2 aria-hidden />{status}</p>;
  if (!info) return <div className="flex flex-wrap items-center justify-between gap-4">
    <p role="status" className="text-lg">{offline ? "Registration is temporarily unavailable." : info === undefined ? "Checking availability…" : "Registration opens soon. Get notified when it’s time to sign up."}</p>
    <EventUpdatesButton slug={NJ_LOVES_BALL_SLUG} />
  </div>;

  return <form onSubmit={submit} className="space-y-6" key={info.version}>
    {!info.live && <p className="font-semibold text-amber-300">Test checkout only · Use sample information. No real bookings.</p>}
    <fieldset>
      <legend className="mb-3 text-lg font-bold">Choose a division</legend>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {info.divisions.map(d=><label key={d.division} className="cursor-pointer rounded-xl border border-white/20 bg-slate-950 p-4 has-checked:border-sky-400 has-checked:bg-blue-950 has-disabled:opacity-60">
          <input type="radio" className="mr-2 accent-sky-400" name="group" required checked={selected===d.division} disabled={!d.remaining} onChange={()=>select(d.division)} />
          <strong>{d.name}</strong>
          <span className="mt-1 block text-sm text-white/75">Grades {d.grades.join(", ")}</span>
          <span className="mt-3 block font-semibold text-sky-200">{offline ? "Updating…" : !d.remaining ? "Full" : d.early ? d.early+" at $65" : "$79 per athlete"}</span>
          <span className="text-sm">{!offline && d.remaining+" of 150 remaining"}</span>
        </label>)}
      </div>
    </fieldset>
    {group && group.remaining>0 && <>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>Athlete’s full name<input required name="athlete" maxLength={100} autoComplete="off" className="field mt-1" /></label>
        <label>Grade<select key={selected} name="grade" className="field mt-1" required defaultValue=""><option value="">Choose grade</option>{group.grades.map(g=><option key={g}>{g}</option>)}</select></label>
        <label>Position<select name="position" className="field mt-1" required defaultValue=""><option value="">Choose position</option>{positions.map(p=><option key={p}>{p}</option>)}</select></label>
        <label>Shirt size<select name="shirt" className="field mt-1" required defaultValue=""><option value="">Choose size</option>{sizes.map(s=><option key={s}>{s}</option>)}</select></label>
        <label>Parent or guardian’s full name<input name="guardian" autoComplete="name" required maxLength={100} className="field mt-1" /></label>
        <label>Parent email<input name="email" type="email" autoComplete="email" required maxLength={254} className="field mt-1" /></label>
        <label>Parent phone<input name="phone" type="tel" autoComplete="tel" required maxLength={24} className="field mt-1" /></label>
      </div>
      <section>
        <h3 className="text-lg font-bold">Event waiver</h3>
        <p className="my-3 whitespace-pre-wrap text-white/85">{info.waiver}</p>
        <label className="flex min-h-12 items-center gap-3"><input className="size-5 shrink-0" name="waiver" type="checkbox" required />I am the parent or legal guardian and agree to the waiver above.</label>
        <label className="flex min-h-12 items-center gap-3"><input className="size-5 shrink-0" name="media" type="checkbox" />I allow 22 NEXT GEN to share event photos and videos of my child. (Optional)</label>
      </section>
      <button type="submit" disabled={busy || offline} className={btnClass({size:"lg"})}><LockKeyhole size={18} />{busy ? "Opening Stripe…" : "Pay $"+price+" with Stripe"}</button>
    </>}
    {group?.remaining===0 && <p role="status">This division is full.</p>}
    {(error || offline) && <p role="alert" className="text-rose-200">{offline ? "Refreshing availability. Checkout is paused." : error}</p>}
  </form>;
}
