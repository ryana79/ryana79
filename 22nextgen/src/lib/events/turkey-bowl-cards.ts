import { parseEmail, parseHeightInches, parseState, parseWeightLb } from "@/lib/import/normalize";
import { POSITIONS } from "@/lib/site";

/** Jotform form that produced the Turkey Bowl 2026 registration export. */
export const TURKEY_BOWL_FORM_ID = "262968164718067";
export const TURKEY_BOWL_CARD_SOURCE = "turkey_bowl_2026";

const SCHOOL_YEAR_END = 2027;

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};

const STREET_SUFFIXES = new Set(["place", "blvd", "boulevard", "drive", "dr", "street", "st", "avenue", "ave", "road", "rd", "lane", "ln", "court", "ct", "way", "circle", "cir", "terrace", "ter", "parkway", "pkwy", "trail", "trl"]);

const SHIRT_WORDS: Record<string, string> = {
  xs: "XS", xxs: "XS", s: "S", sm: "S", small: "S", m: "M", med: "M", medium: "M", l: "L", lg: "L", large: "L", xl: "XL", xxl: "XL",
};

export type TurkeyBowlCardInput = {
  submittedOn?: string;
  athleteName?: string;
  cardText?: string;
  guardianEmail?: string;
  address?: string;
  guardianPhone?: string;
  signatureUrl?: string;
  photoUrl?: string;
  instagram?: string;
  paymentText?: string;
};

export type TurkeyBowlCard = {
  submissionId: string;
  formId: string;
  submittedOn: string | null;
  athleteName: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  town: string | null;
  state: string | null;
  team: string | null;
  grade: number | null;
  age: number | null;
  graduationYear: number | null;
  heightIn: number | null;
  weightLb: number | null;
  shirtSize: string | null;
  primaryPosition: string | null;
  secondaryPosition: string | null;
  positionRaw: string | null;
  instagram: string | null;
  photoUrl: string | null;
  paymentAmount: string | null;
  transactionId: string | null;
  rawCard: string;
  warnings: string[];
};

function clean(value: string | undefined): string {
  return (value ?? "").replace(/\u00a0/g, " ").replace(/[“”″]/g, '"').replace(/[‘’′]/g, "'").replace(/\s+/g, " ").trim();
}

function titleCase(value: string): string {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

export function parseSubmittedOn(value: string | undefined): string | null {
  const s = clean(value);
  const m = s.match(/^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/);
  if (!m) return null;
  const month = MONTHS[m[1].slice(0, 3).toLowerCase()];
  const day = Number(m[2]);
  const year = Number(m[3]);
  if (!month || day < 1 || day > 31) return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function submissionIdFromUrl(value: string | undefined): string | null {
  const ids = [...(value ?? "").matchAll(/(\d{12,24})(?=\/|_)/g)].map((match) => match[1]).filter((id) => id !== TURKEY_BOWL_FORM_ID);
  return ids.at(-1) ?? null;
}

function townFromAddress(address: string): { town: string | null; state: string | null } {
  const match = address.match(/,\s*([A-Za-z .]+?)\s*,\s*\d{5}\b/);
  if (!match || match.index === undefined) return { town: null, state: null };
  const state = parseState(match[1]);
  const words = address.slice(0, match.index).trim().split(/\s+/);
  let suffixAt = -1;
  words.forEach((word, index) => {
    if (STREET_SUFFIXES.has(word.toLowerCase().replace(/\./g, ""))) suffixAt = index;
  });
  const cityWords = suffixAt >= 0 ? words.slice(suffixAt + 1) : words.slice(-1);
  const town = cityWords.join(" ").replace(/[,]+$/g, "").trim();
  return { town: town ? titleCase(town) : null, state };
}

function parseShirt(text: string): string | null {
  const labeled = text.match(/(?:shirt(?:\s*size)?|size)\s*[:\-]?\s*([a-z0-9' ]{1,24})/i);
  const source = labeled?.[1] ?? text;
  const youth = /youth|\by(?:m|l|s|xl)\b/i.test(source) || /^\s*y(?:m|l|s|xl)\b/i.test(text);
  const adult = /adult|men(?:'|’)s|\bmens\b/i.test(source) || /^\s*(?:as|am|al|axl|axs)\b/i.test(text);
  const code = source.match(/\b(xxs|xs|small|sm|medium|med|large|lg|xxl|xl|s|m|l)\b/i);
  const short = text.match(/^\s*(y?xxs|y?xs|ym|yl|ys|yxl|axs|as|am|al|axl)\b/i);
  let size = code ? SHIRT_WORDS[code[1].toLowerCase()] : null;
  if (!size && short) {
    const token = short[1].toLowerCase();
    if (token.startsWith("y") && token.length > 1) return `Youth ${SHIRT_WORDS[token.slice(1)] ?? token.slice(1).toUpperCase()}`;
    if (token.startsWith("a") && token.length > 1) return `Adult ${SHIRT_WORDS[token.slice(1)] ?? token.slice(1).toUpperCase()}`;
    size = SHIRT_WORDS[token] ?? null;
  }
  if (!size) return null;
  if (youth) return `Youth ${size}`;
  if (adult) return `Adult ${size}`;
  return size;
}

function parseAge(text: string): number | null {
  const match = text.match(/\bage\s*[:\-]?\s*(\d{1,2})\b/i) ?? text.match(/\b(\d{1,2})\s*(?:years?\s*old|y\/?o|yrs?\s*old|yrs?)\b/i);
  if (!match) return null;
  const age = Number(match[1]);
  return age >= 5 && age <= 19 ? age : null;
}

function parseGradeText(text: string): number | null {
  if (/\bfreshman\b/i.test(text)) return 9;
  const found: number[] = [];
  for (const match of text.matchAll(/\b(\d{1,2})\s*(?:st|nd|rd|th|tg)\b/gi)) found.push(Number(match[1]));
  for (const match of text.matchAll(/\bgrade\s*[:\-]?\s*(\d{1,2})\b/gi)) found.push(Number(match[1]));
  for (const match of text.matchAll(/\b(\d{1,2})\s+grade\b/gi)) found.push(Number(match[1]));
  return found.find((grade) => grade >= 1 && grade <= 12) ?? null;
}

function parseHeightText(text: string): number | null {
  const direct = parseHeightInches(text);
  if (direct) return direct;
  const patterns = [
    /(\d)\s*(?:'|ft|feet|foot)\s*(\d{1,2}(?:\.\d)?)?/,
    /(\d)\s*"\s*(\d{1,2})\s*'?/,
    /(?:height|hight|ht)\s*[:\-]?\s*(\d)\s*,\s*(\d{1,2})/,
    /\b([3-6])\s*,\s*(1[01]|\d)\b/,
    /\b([3-6])\s*-\s*(\d{1,2})(?!\s*(?:st|nd|rd|th|grade|u\b))/i,
    /(\d{2}(?:\.\d)?)\s*(?:inches|inch|")/,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (!match) continue;
    if (match[2] !== undefined && Number(match[1]) <= 7) {
      const inches = Number(match[1]) * 12 + Number(match[2]);
      if (inches >= 36 && inches <= 84) return inches;
    }
    if (match[2] === undefined) {
      const inches = Number(match[1]);
      if (inches >= 36 && inches <= 84) return inches;
    }
  }
  return null;
}

function parseWeightText(text: string): number | null {
  const match = text.match(/(\d{2,3}(?:\.\d)?)\s*(?:lbs?|pounds?)\b/i)
    ?? text.match(/(?:weight|wt)\s*[:\-]?\s*(\d{2,3}(?:\.\d)?)\b/i)
    ?? text.match(/(?:'|ft|feet|foot|inches|inch)\s*\d{0,2}\s*"?\s*[\/|, ]+\s*(\d{2,3})\b/i)
    ?? text.match(/"\s*(\d{2,3})\b/);
  if (!match) return null;
  return parseWeightLb(match[1]);
}

const POSITION_TOKEN: [RegExp, string][] = [
  [/^(quarterbacks?|qb)$/i, "QB"],
  [/^(running\s*backs?|full\s*backs?|half\s*backs?|rb|fb)$/i, "RB"],
  [/^(wide\s*receivers?|receivers?|wr)$/i, "WR"],
  [/^(tight\s*ends?|te)$/i, "TE"],
  [/^(offensive\s*line|offensive\s*tackle|right\s*tackle|left\s*tackle|left\s*guard|right\s*guard|offensive\s*guard|linemen|lineman|tackles?|guards?|centers?|ol|ot|og|rt|lg|c)$/i, "OL"],
  [/^(defensive\s*line|d\s*line|defensive\s*tackle|defensive\s*end|nose\s*guard|dl|dt|de)$/i, "DL"],
  [/^(line\s*backers?|linebackers?|outside\s*linebackers?|olb|ilb|mlb|lb)$/i, "LB"],
  [/^(defensive\s*backs?|db)$/i, "DB"],
  [/^(cornerbacks?|corners?|cb)$/i, "CB"],
  [/^(free\s*safet(?:y|ies)|safet(?:y|ies)|fs|ss|s)$/i, "S"],
  [/^(kickers?|punters?|k|p|kp)$/i, "K/P"],
  [/^(athletes?|ath|kick\s*return)$/i, "ATH"],
];

const POSITION_SCAN: [RegExp, string][] = [
  [/\bquarter\s*backs?\b|\bqb\b/i, "QB"],
  [/\brunning\s*backs?\b|\bfull\s*backs?\b|\b(?:rb|fb)\b/i, "RB"],
  [/\bwide\s*receivers?\b|\breceivers?\b|\bwr\b|\bwe-s\b/i, "WR"],
  [/\btight\s*ends?\b|\bte\b/i, "TE"],
  [/\bdefensive\s*(?:tackle|end|line)\b|\bd[\s-]?line\b|\bd\s+tackle\b|\b(?:dl|dt|de)\b|\bnose\s*guard\b/i, "DL"],
  [/\boffensive\s*(?:tackle|line|guard)\b|\blinem[ae]n\b|\b(?:ol|ot|og|rt|lg)\b/i, "OL"],
  [/\bline\s*backers?\b|\bmiddle\s*linebackers?\b|\b(?:olb|ilb|mlb|lb|ml)\b/i, "LB"],
  [/\bdefensive\s*backs?\b|\bdb\b/i, "DB"],
  [/\bcorner(?:\s*backs?)?\b|\bcb\b/i, "CB"],
  [/\bsafet(?:y|ies)\b|\b(?:fs|ss)\b|(?:^|[/\s])s(?:$|[/\s,])/i, "S"],
  [/\bkickers?\b|\bpunters?\b|\bkick\s*return\b/i, "K/P"],
  [/\bathletes?\b|\bath\b/i, "ATH"],
];

export function parsePositions(text: string): string[] {
  const source = text.replace(/\bwe-s\b/gi, "WR/S");
  const hits: { index: number; code: string }[] = [];
  const add = (index: number, code: string) => {
    if ((POSITIONS as readonly string[]).includes(code) && !hits.some((hit) => hit.code === code)) hits.push({ index, code });
  };
  const offensive = source.search(/offensive/i);
  if (offensive >= 0 && /tackle|line|guard|center/i.test(source)) add(offensive, "OL");
  const defensive = source.search(/defensive/i);
  if (defensive >= 0 && /tackle|line|end|guard/i.test(source)) add(defensive, "DL");
  for (const [pattern, code] of POSITION_SCAN) {
    const match = pattern.exec(source);
    if (match) add(match.index, code);
  }
  for (const piece of source.split(/\s*(?:\||\/|,|\+|&|\band\b)\s*/i)) {
    const token = piece.trim();
    const hit = POSITION_TOKEN.find(([pattern]) => pattern.test(token));
    if (hit) add(source.indexOf(token), hit[1]);
  }
  return hits.sort((a, b) => a.index - b.index).map((hit) => hit.code);
}

function labeled(text: string, label: string): string | null {
  const match = text.match(new RegExp(`(?:^|[|/,]|\\s)${label}\\s*[:\\-]\\s*([^|]+)`, "i"));
  return match ? match[1].trim() : null;
}

function teamFrom(text: string, labeledTeam: string | null): string | null {
  const labeled = labeledTeam?.split(/position\s*:/i)[0]?.replace(/[.\s]+$/g, "").trim();
  if (labeled && labeled.length <= 48 && !/\b(grade|height|weight|shirt)\b/i.test(labeled)) return titleCase(labeled);
  const club = String.raw`braves|rebels|hawks|knights|rams|bulldogs|bull\s*dawgs|eagles|mustangs|huskies|cougars|raiders|hornets|bombers|wolves|wolverines|falcons|chiefs|tigers|minutemen|chargers|revolution|panthers|bears|lions|warriors|crusaders|patriots|colts|stallions|wildcats`;
  const match = text.match(new RegExp(`([A-Za-z0-9]+(?:[\\s-][A-Za-z0-9]+){0,3}[\\s-]+(?:${club}))`, "i"));
  if (!match) return null;
  return titleCase(match[1].replace(/\s+/g, " ").trim());
}

function cleanTown(town: string | null): string | null {
  if (!town) return null;
  const last = town.split(",").map((part) => part.trim()).filter(Boolean).at(-1) ?? town;
  const cleaned = last.replace(/^(?:apt|apartment|unit|#)\s*[\w-]+\s+/i, "").replace(/^#?\d+\s+/, "").trim();
  return cleaned ? titleCase(cleaned) : null;
}

export function parseTurkeyBowlCard(input: TurkeyBowlCardInput, index = 0): TurkeyBowlCard | null {
  const athleteName = clean(input.athleteName);
  const nameParts = athleteName.split(/\s+/).filter(Boolean);
  if (nameParts.length < 2) return null;
  const warnings: string[] = [];
  const rawCard = clean(input.cardText);
  const address = clean(input.address) || null;
  const fromAddress = address ? townFromAddress(address) : { town: null, state: null };
  const labeledTown = labeled(rawCard, "town");
  const labeledTeam = labeled(rawCard, "team");
  const labeledPosition = labeled(rawCard, "position");
  const positions = parsePositions(labeledPosition ?? rawCard);
  const grade = parseGradeText(rawCard);
  const heightIn = parseHeightText(rawCard);
  const weightLb = parseWeightText(rawCard);
  if (!rawCard) warnings.push("No player-card write-up.");
  if (rawCard && !heightIn) warnings.push("Height was not readable.");
  if (rawCard && !weightLb) warnings.push("Weight was not readable.");
  if (rawCard && !grade) warnings.push("Grade was not readable.");
  if (rawCard && positions.length === 0) warnings.push("Position was not readable.");
  const photo = clean(input.photoUrl);
  const payment = clean(input.paymentText);
  const amount = payment.match(/\$(\d+(?:\.\d{2})?)/);
  const transaction = payment.match(/Transaction ID:\s*(\S+)/i);
  const submissionId = submissionIdFromUrl(input.signatureUrl) ?? submissionIdFromUrl(input.photoUrl) ?? `row-${index + 2}`;
  const instagram = clean(input.instagram).replace(/^@/, "") || null;
  return {
    submissionId,
    formId: TURKEY_BOWL_FORM_ID,
    submittedOn: parseSubmittedOn(input.submittedOn),
    athleteName,
    firstName: nameParts[0],
    lastName: nameParts.slice(1).join(" "),
    email: parseEmail(input.guardianEmail ?? ""),
    phone: clean(input.guardianPhone) || null,
    address,
    town: cleanTown(fromAddress.town) ?? cleanTown(labeledTown),
    state: fromAddress.state ?? (/\bnj\b|new jersey/i.test(`${rawCard} ${address ?? ""}`) ? "NJ" : null),
    team: teamFrom(rawCard, labeledTeam),
    grade,
    age: parseAge(rawCard),
    graduationYear: grade ? SCHOOL_YEAR_END + (12 - grade) : null,
    heightIn,
    weightLb,
    shirtSize: parseShirt(rawCard),
    primaryPosition: positions[0] ?? null,
    secondaryPosition: positions[1] ?? null,
    positionRaw: labeledPosition ?? (positions.length ? positions.join("/") : null),
    instagram,
    photoUrl: photo.startsWith("https://www.jotform.com/uploads/") ? photo.split("?")[0] : null,
    paymentAmount: amount?.[1] ?? null,
    transactionId: transaction?.[1] ?? null,
    rawCard,
    warnings,
  };
}
