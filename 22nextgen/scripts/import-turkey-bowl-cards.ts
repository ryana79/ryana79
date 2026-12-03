/**
 * Import a Turkey Bowl Jotform registration export into private draft player cards.
 *
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npx tsx scripts/import-turkey-bowl-cards.ts /path/to/export.xlsx
 *
 * Profiles stay unpublished. Re-running the same file updates the same registrations
 * and does not create a second athlete for the same submission.
 */
import { createClient } from "@supabase/supabase-js";
import ExcelJS from "exceljs";
import { applyTurkeyBowlCards } from "../src/lib/events/turkey-bowl-import";
import { parseTurkeyBowlCard, type TurkeyBowlCardInput } from "../src/lib/events/turkey-bowl-cards";

function text(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (value instanceof Date) return value.toDateString();
  if (typeof value === "object" && "text" in value && value.text) return String(value.text);
  if (typeof value === "object" && "hyperlink" in value && value.hyperlink) return String(value.hyperlink);
  if (typeof value === "object" && "richText" in value && Array.isArray(value.richText)) return value.richText.map((part) => part.text).join("");
  return String(value);
}

function column(headers: string[], pattern: RegExp): number {
  return headers.findIndex((header) => pattern.test((header ?? "").trim()));
}

async function rowsFrom(path: string): Promise<TurkeyBowlCardInput[]> {
  const book = new ExcelJS.Workbook();
  await book.xlsx.readFile(path);
  const sheet = book.worksheets[0];
  if (!sheet) throw new Error("The workbook has no sheet.");
  const headers: string[] = [];
  sheet.getRow(1).eachCell((cell, index) => {
    headers[index] = text(cell.value);
  });
  const at = {
    date: column(headers, /submission date/i),
    name: column(headers, /athletes name/i),
    card: column(headers, /player card information/i),
    email: column(headers, /guardian email/i),
    address: column(headers, /^address$/i),
    phone: column(headers, /guardian phone/i),
    signature: column(headers, /liability waiver/i),
    photo: column(headers, /player card image|photo of athlete/i),
    instagram: column(headers, /instagram/i),
    payment: column(headers, /registration payment/i),
  };
  if (at.name < 0 || at.card < 0) throw new Error("The sheet needs the athlete name and player card columns.");
  const rows: TurkeyBowlCardInput[] = [];
  sheet.eachRow((row, number) => {
    if (number === 1) return;
    const cell = (index: number) => (index > 0 ? text(row.getCell(index).value) : "");
    rows.push({
      submittedOn: cell(at.date),
      athleteName: cell(at.name),
      cardText: cell(at.card),
      guardianEmail: cell(at.email),
      address: cell(at.address),
      guardianPhone: cell(at.phone),
      signatureUrl: cell(at.signature),
      photoUrl: cell(at.photo),
      instagram: cell(at.instagram),
      paymentText: cell(at.payment),
    });
  });
  return rows;
}

async function main() {
  const path = process.argv[2];
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!path) throw new Error("Pass the path to the Jotform export.");
  if (!url && key) throw new Error("SUPABASE_URL is required.");
  const inputs = await rowsFrom(path);
  const cards = inputs.map((row, index) => parseTurkeyBowlCard(row, index)).filter((card) => card !== null);
  if (!key) {
    const count = (pick: (card: (typeof cards)[number]) => unknown) => cards.filter((card) => pick(card)).length;
    console.log(JSON.stringify({ rows: inputs.length, cards: cards.length, photos: count((card) => card.photoUrl), towns: count((card) => card.town), teams: count((card) => card.team), heights: count((card) => card.heightIn), weights: count((card) => card.weightLb), positions: count((card) => card.primaryPosition), dryRun: true }));
    return;
  }
  if (!url) throw new Error("SUPABASE_URL is required.");
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const result = await applyTurkeyBowlCards(supabase, cards);
  console.log(JSON.stringify({ rows: inputs.length, cards: cards.length, ...result }));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Import failed.");
  process.exit(1);
});
