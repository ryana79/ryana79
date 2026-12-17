import { it, expect } from "vitest";
import { createDb, addUser, as } from "./harness";

it("isolates rosters, honors tiers and prevents overbooking across five divisions", async()=>{
  const db = await createDb();
  try {
    const admin = await addUser(db,"admin@example.org",["admin"]);
    const parent = await addUser(db,"parent@example.org");
    const form = {athlete:"Sample",grade:4,position:"QB",shirt:"YS",guardian:"Parent",
      email:"test@example.org",phone:"5555555555",waiver:true,media:false,waiverText:"test",divisionName:"Test"};
    const reserve = (i:number,cents:number,division=1)=>db.query<{id:string|null}>(
      "select nlb_reserve(false,$1,$2,$3) id",[division,cents,JSON.stringify({...form,athlete:"Sample "+i})]).then(r=>r.rows[0].id);
    for (const actor of [null,parent,admin]) {
      await expect(as(db,actor,()=>reserve(1,6500))).rejects.toThrow();
    }
    await as(db,"service",async()=>{
      for(let i=1;i<=50;i++) expect(await reserve(i,6500)).toBeTruthy();
      expect(await reserve(51,6500)).toBeNull();
      for(let i=51;i<=150;i++) expect(await reserve(i,7900)).toBeTruthy();
      expect(await reserve(151,7900)).toBeNull();
      for(let d=2;d<=5;d++) expect(await reserve(150+d,6500,d)).toBeTruthy();
      await expect(reserve(1,6500,2)).rejects.toThrow();
      expect((await db.query("select * from nlb_inventory(false)")).rows[0]).toEqual({division:1,early:0,remaining:0});
      expect((await db.query("select * from nlb_inventory(true)")).rows[0]).toEqual({division:1,early:50,remaining:150});
      await db.exec("update nlb_registrations set session_id='cs_test_sample',paid_at=now() where slot=1 and division=1");
      await db.exec("update nlb_registrations set created_at=now()-interval '7 minutes' where slot<=2 and division=1");
      expect(await reserve(151,7900)).toBeNull();
      expect(await reserve(151,6500)).toBeTruthy();
    });
    const read = ()=>db.query("select athlete from nlb_registrations");
    await expect(as(db,null,read)).rejects.toThrow();
    expect((await as(db,parent,read)).rows).toHaveLength(0);
    expect((await as(db,admin,read)).rows).toEqual([{athlete:"Sample 1"}]);
  } finally { await db.close(); }
});
