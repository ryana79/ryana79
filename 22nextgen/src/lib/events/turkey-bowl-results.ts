/** Hand-recorded Turkey Bowl 2026 combine marks. Troy Schuman is intentionally absent. */

export type TurkeyBowlMark = {
  name: string;
  aliases?: string[];
  group: string;
  forty?: number[];
  shuttle?: number[];
  vertical?: number[];
  broad?: string[];
};

export type RosterAthlete = { id: string; first_name: string; last_name: string; current_grade: number | null; graduation_year: number | null };

const FIRST_ALIASES: Record<string, string[]> = {
  michael: ["mike", "mikey"],
  mike: ["michael", "mikey"],
  mikey: ["michael", "mike"],
  nicholas: ["nick", "nicky", "nico"],
  nick: ["nicholas", "nicky"],
  nicky: ["nicholas", "nick"],
  nico: ["nicholas", "nick"],
  dominick: ["dom", "dominic"],
  dominic: ["dom", "dominick"],
  dom: ["dominick", "dominic"],
  joseph: ["joe"],
  joe: ["joseph"],
  matthew: ["matt"],
  matt: ["matthew"],
  jonathan: ["john", "jon"],
  john: ["jonathan", "jon"],
  william: ["will"],
  anthony: ["tony"],
  jackson: ["jack"],
  jack: ["jackson"],
};

export function normName(value: string): string {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

export function broadInches(raw: string): number | null {
  const text = raw.trim().toLowerCase().replace(/[’′]/g, "'").replace(/[”″]/g, '"');
  const feet = text.match(/^(\d{1,2})\s*'\s*(\d{1,2})?/);
  if (feet) {
    const inches = Number(feet[1]) * 12 + Number(feet[2] ?? 0);
    return inches >= 30 && inches <= 180 ? inches : null;
  }
  const bare = text.match(/^(\d{1,2})$/);
  if (!bare) return null;
  const n = Number(bare[1]);
  const inches = n <= 12 ? n * 12 : n;
  return inches >= 30 && inches <= 180 ? inches : null;
}

function levenshtein(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let prev = i - 1;
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const next = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = row[j];
      row[j] = next;
    }
  }
  return row[b.length];
}

function firstMatches(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (a === b || a.startsWith(b) || b.startsWith(a)) return true;
  return (FIRST_ALIASES[a] ?? []).includes(b) || (FIRST_ALIASES[b] ?? []).includes(a);
}

function lastMatches(want: string, have: string): boolean {
  if (!want || !have) return false;
  if (want === have) return true;
  if (want.length >= 4 && (have.startsWith(`${want} `) || want.startsWith(`${have} `))) return true;
  return want.length > 3 && have.length > 3 && levenshtein(want, have) <= 2;
}

function candidateNames(mark: TurkeyBowlMark): string[] {
  return [mark.name, ...(mark.aliases ?? [])].map(normName).filter(Boolean);
}

/** Match a handwritten name to one roster athlete. Ambiguous or Schuman names do not match. */
export function matchMark(mark: TurkeyBowlMark, roster: RosterAthlete[]): RosterAthlete | null {
  const names = candidateNames(mark);
  if (names.some((name) => name.includes("schuman"))) return null;
  const exact = new Map<string, RosterAthlete>();
  const fuzzy = new Map<string, RosterAthlete>();
  for (const athlete of roster) {
    const first = normName(athlete.first_name);
    const last = normName(athlete.last_name);
    const full = `${first} ${last}`.trim();
    for (const name of names) {
      if (full === name) exact.set(athlete.id, athlete);
      const parts = name.split(" ");
      const wantFirst = parts[0] ?? "";
      const wantLast = parts.slice(1).join(" ");
      if (wantLast && lastMatches(wantLast, last) && firstMatches(wantFirst, first)) fuzzy.set(athlete.id, athlete);
    }
  }
  if (exact.size === 1) return [...exact.values()][0];
  if (exact.size > 1) return null;
  return fuzzy.size === 1 ? [...fuzzy.values()][0] : null;
}

export const TURKEY_BOWL_MARKS: TurkeyBowlMark[] = [
  { name: "James Sterli", aliases: ["James Storti", "James Sterling"], group: "A1", forty: [6.0], broad: ["5'10"], vertical: [16.8], shuttle: [4.81] },
  { name: "Michael Zbzierski", group: "A1", forty: [6.7], broad: ["4'6"], vertical: [12.4], shuttle: [5.13] },
  { name: "Aiden Melchor", group: "A1", forty: [5.29], broad: ["7'8"], vertical: [18.7], shuttle: [4.08] },
  { name: "Gavin Schefer", aliases: ["Gavin Schaefer", "Gavin Schafer"], group: "A1", forty: [5.56], broad: ["6'0"], vertical: [26.3], shuttle: [4.66] },
  { name: "Frankie Ruiz", aliases: ["Frank Ruiz"], group: "A1", forty: [5.14], broad: ["5'10"], vertical: [15.1], shuttle: [4.36] },
  { name: "Aaryan Shopra", aliases: ["Aayan Chopra", "Aaryan Chopra"], group: "A1", forty: [7.19], broad: ["3'8"], vertical: [10.8], shuttle: [5.9] },
  { name: "Carson Hollwetz", aliases: ["Carson Hollwitz"], group: "A1", forty: [5.53], broad: ["4'10"], vertical: [18.3], shuttle: [4.96] },
  { name: "Carter Buccheri", aliases: ["Carter Bucheri"], group: "A1", forty: [5.93], broad: ["6'4"], vertical: [18.4], shuttle: [4.96] },
  { name: "Chase Umpf", group: "A1", forty: [5.37], broad: ["6'2"], vertical: [17.8], shuttle: [4.88] },
  { name: "Lorenzo Barbale", aliases: ["Lorenzo Banbale"], group: "A1", forty: [5.1], broad: ["6'10"], vertical: [19.4], shuttle: [4.03] },
  { name: "Jake Flynn", group: "A1", forty: [5.1], broad: ["6'0"], vertical: [21.2], shuttle: [4.16] },
  { name: "Tyler Ellis", group: "A1", forty: [5.0], broad: ["8'0"], vertical: [26.0], shuttle: [3.95] },
  { name: "Johnny Agostino", aliases: ["John Agostino"], group: "A1", forty: [4.84], broad: ["6'8"], vertical: [22.5], shuttle: [4.03] },

  { name: "Dom Atha", aliases: ["Dominick Atha", "Dominic Atha"], group: "A2", forty: [5.18], shuttle: [4.82], broad: ["7'0"], vertical: [8.9] },
  { name: "Nicky Atha", aliases: ["Nick Atha", "Nicholas Atha"], group: "A2", forty: [5.22], shuttle: [4.8], broad: ["7'6"], vertical: [21.5] },
  { name: "Joseph Pujia", group: "A2", forty: [5.34], shuttle: [4.82], broad: ["7'0"], vertical: [22.2] },
  { name: "Paul Costa", group: "A2", forty: [5.19], shuttle: [4.92], broad: ["6'10"], vertical: [17.0] },
  { name: "Chris Engelbrecht", aliases: ["Christopher Engelbrecht"], group: "A2", forty: [5.82], shuttle: [5.88], broad: ["6'6"], vertical: [16.2] },
  { name: "Lucas Giacoli", group: "A2", forty: [5.03], shuttle: [4.83], broad: ["7'10"], vertical: [22.2] },
  { name: "Logan Hatton", group: "A2", forty: [6.04], shuttle: [4.82], broad: ["6'2"], vertical: [17.4] },
  { name: "William Lovise", aliases: ["William Louise", "Will Lovise"], group: "A2", forty: [5.04], shuttle: [5.31], broad: ["6'8"], vertical: [19.5] },
  { name: "Mike Mercado", aliases: ["Michael Mercado"], group: "A2", forty: [5.0], shuttle: [5.3], broad: ["7'2"], vertical: [26.0] },
  { name: "Jeff Papeun", aliases: ["Jeff Papcun", "Jeffrey Papcun"], group: "A2", forty: [5.69], shuttle: [4.85], broad: ["6'8"], vertical: [21.6] },
  { name: "Anthony Scala", group: "A2", forty: [5.62], shuttle: [5.04], broad: ["6'4"], vertical: [19.9] },
  { name: "Kasen Summey", group: "A2", forty: [6.9], shuttle: [4.9], broad: ["5'0"], vertical: [18.9] },

  { name: "Yasaya Bennet", aliases: ["Yasaya Bennett", "Isaiah Bennett"], group: "B3", forty: [4.48], shuttle: [4.99], vertical: [23.8], broad: ["7'0"] },
  { name: "David Castro", group: "B3", forty: [5.73], shuttle: [4.99], vertical: [22.2], broad: ["7'0"] },
  { name: "Andrew Cangliaro", aliases: ["Andrew Cangialosi", "Andrew Cagliaro"], group: "B3", forty: [5.71], shuttle: [5.28], vertical: [24], broad: ["8'0"] },
  { name: "Barry Duncan", group: "B3", forty: [5.04], shuttle: [5.15], vertical: [12.1], broad: ["6'6"] },
  { name: "Mike Hickey", aliases: ["Michael Hickey"], group: "B3", forty: [6.21], shuttle: [4.97], vertical: [18.7], broad: ["6'8"] },
  { name: "Kybree Kitchen", group: "B3", forty: [5.78], shuttle: [5.28], vertical: [19.4], broad: ["6'0"] },
  { name: "Jayce Martinez", aliases: ["Jace Martinez"], group: "B3", forty: [6.4], shuttle: [5.65], vertical: [14.2], broad: ["4'10"] },
  { name: "John O'Brien", aliases: ["John O'Brien-Skubienski", "John Sisam"], group: "B3", forty: [5.66], shuttle: [4.91], vertical: [20.3], broad: ["7'6"] },
  { name: "Ben Reyes", aliases: ["Benjamin Reyes"], group: "B3", forty: [6.11], shuttle: [4.14], vertical: [15.2], broad: ["5'10"] },
  { name: "Valentino Rizzo", group: "B3", forty: [5.78], shuttle: [5.2], vertical: [20], broad: ["6'6"] },
  { name: "Jayden Smith", group: "B3", forty: [5.13], shuttle: [4.48], vertical: [24.6], broad: ["7'0"] },
  { name: "Mathew Vega", aliases: ["Matthew Vega"], group: "B3", forty: [6.11], shuttle: [5.09], vertical: [17.4], broad: ["7'0"] },
  { name: "Cam Warsagger", aliases: ["Cam Warshauer", "Cameron Warshauer"], group: "B3", forty: [6.11], shuttle: [5.09], vertical: [17.4], broad: ["7'0"] },

  { name: "Mu'Adh Dailey", aliases: ["Muadh Dailey", "Mu Adh Dailey"], group: "A3", broad: ["7'8"], forty: [5.0], vertical: [23.8], shuttle: [5.16] },
  { name: "Brandon Estevez", group: "A3", broad: ["6'8"], forty: [5.19], vertical: [19.3], shuttle: [5.62] },
  { name: "Jaiel Graham", aliases: ["Jaiel Graham"], group: "A3", broad: ["6'6"], forty: [5.9], vertical: [12.6], shuttle: [5.84] },
  { name: "Andre Jackson", group: "A3", broad: ["6'8"], forty: [6.5], vertical: [9.6], shuttle: [6.43] },
  { name: "Joseph Lubrano", group: "A3", broad: ["5'8"], forty: [5.7], vertical: [16.7], shuttle: [5.28] },
  { name: "Rafael Marquez", group: "A3", broad: ["7'8", "7'10"], forty: [4.85], vertical: [26.2], shuttle: [4.66] },
  { name: "Lorenzo Milano", group: "A3", broad: ["6'10", "7'2"], forty: [5.45], vertical: [20.5], shuttle: [5.22] },
  { name: "Vincent Pernice", group: "A3", broad: ["5'10"], forty: [7.7], vertical: [15.5], shuttle: [6.19] },
  { name: "Kyle Schifter", aliases: ["Kyle Schifter"], group: "A3", broad: ["6'8"], forty: [5.54], vertical: [18.8], shuttle: [4.82] },
  { name: "George Tenezaca", group: "A3", broad: ["5'10"], forty: [5.84], vertical: [16.0], shuttle: [5.22] },

  { name: "Ethan Arrighetta", aliases: ["Ethan Arighetta", "Ethan Arrigheta"], group: "A4", vertical: [18.3], shuttle: [5.44], broad: ["6'4"], forty: [5.75] },
  { name: "Noah Benfeld", aliases: ["Noah Benfield"], group: "A4", vertical: [9.9], shuttle: [6.16], broad: ["4'0"], forty: [6.5] },
  { name: "Jake Damasio", aliases: ["Jake Damascio", "Jacob Damasio"], group: "A4", vertical: [15.9], shuttle: [6.02], broad: ["5'2"], forty: [5.78] },
  { name: "Jayson Gutierrez", aliases: ["Jason Gutierrez", "Jayson Gutierrez"], group: "A4", vertical: [18.1], shuttle: [5.03], broad: ["5'10"], forty: [5.96] },
  { name: "Harrison Jackson", group: "A4", vertical: [20.4], shuttle: [4.51], broad: ["6'8"], forty: [5.09] },
  { name: "Salvatore Lubrano", aliases: ["Sal Lubrano"], group: "A4", vertical: [16.4], shuttle: [4.98], broad: ["5'8"], forty: [5.72] },
  { name: "Kenny McLaughlin", aliases: ["Kenneth McLaughlin", "Kenny McLaughlin III"], group: "A4", vertical: [10.4], shuttle: [6.12], broad: ["4'0"], forty: [7.68] },
  { name: "Thomas Miller", group: "A4", vertical: [13.7], shuttle: [5.45], broad: ["5'1"], forty: [5.9] },
  { name: "Samuel School", aliases: ["Samuel Scholl"], group: "A4", vertical: [16], shuttle: [5.57], broad: ["5'6"], forty: [5.8] },
  { name: "Jamal Thorpe", group: "A4", vertical: [19.1], shuttle: [5.02], broad: ["6'4"], forty: [5.31] },
  { name: "Matthew Tobin", aliases: ["Matt Tobin"], group: "A4", vertical: [14.2], shuttle: [4.84], broad: ["5'6"], forty: [6.03] },

  { name: "Patrick Bagley", group: "B1", forty: [5.6, 5.71], vertical: [16.1], shuttle: [5.69, 5.34], broad: ["5'10", "6'2"] },
  { name: "Miles Block", group: "B1", forty: [4.9, 4.88], vertical: [24.2], shuttle: [4.8, 4.81], broad: ["7'10"] },
  { name: "Nico Carulli", aliases: ["Nicholas Carulli"], group: "B1", forty: [5.5, 5.67], vertical: [18.1], shuttle: [4.93, 4.94], broad: ["7'0", "6'4"] },
  { name: "Nicky DiGiovanni", aliases: ["Nick DiGiovanni", "Nicholas DiGiovanni"], group: "B1", forty: [5.7, 5.83], vertical: [17.7], shuttle: [5.03], broad: ["6'7", "6'10"] },
  { name: "Elijah Guzman", group: "B1", forty: [5.6, 5.73], vertical: [20.7], shuttle: [5.0], broad: ["7'1", "7'6"] },
  { name: "Yayah Jalloh", group: "B1", forty: [5.65, 5.82], vertical: [21.1], shuttle: [5.03], broad: ["6'8", "7'0"] },
  { name: "Luis Maldonado", group: "B1", forty: [6.1, 5.9], vertical: [17.6], shuttle: [5.0], broad: ["6'2"] },
  { name: "Gabriel Medero", group: "B1", forty: [5.08, 4.9], vertical: [21.3], shuttle: [5.12], broad: ["7'2", "7'6"] },
  { name: "Javian Morris", group: "B1", forty: [5.69, 5.79], vertical: [26.8], shuttle: [5.0], broad: ["6'2", "6'8"] },
  { name: "Ahmad Shaw", group: "B1", forty: [5.4, 5.57], vertical: [21.7], shuttle: [5.53], broad: ["6'10", "7'0"] },
  { name: "Lucas Toro", group: "B1", forty: [4.98, 5.09], vertical: [22.9], shuttle: [4.94], broad: ["7'10", "8'6"] },
  { name: "Justice Turner", group: "B1", forty: [6.31, 6.51], vertical: [15.6], shuttle: [5.62], broad: ["5'8", "6'0"] },

  { name: "Matthew Corley", aliases: ["Matthew Corley Jr"], group: "Younger A", forty: [6.75], shuttle: [8.75], broad: ["5'2"], vertical: [13.2] },
  { name: "Jaxon Figueroa", group: "Younger A", forty: [7.12], shuttle: [8.63], broad: ["3'8"], vertical: [12] },
  { name: "Gatsby Flores", group: "Younger A", forty: [6.75], shuttle: [6.72], broad: ["4'10"], vertical: [13] },
  { name: "Logan Fox", group: "Younger A", forty: [7.6], shuttle: [7.72], broad: ["3'8"], vertical: [11.7] },
  { name: "Jaxson Glock", aliases: ["Jaxon Glock"], group: "Younger A", forty: [6.84], shuttle: [7.53], broad: ["5'0"], vertical: [13] },
  { name: "Carmine Gucciardo", group: "Younger A", forty: [7.4], shuttle: [7.67], broad: ["3'8"], vertical: [11.8] },
  { name: "Vincent Padell", group: "Younger A", forty: [6.58], shuttle: [7.36], broad: ["5'6"], vertical: [12.8] },
  { name: "Vincent Perillo", group: "Younger A", forty: [6.58] },
  { name: "Mikey Russo", aliases: ["Michael Russo"], group: "Younger A", forty: [6.56], shuttle: [7.56], broad: ["4'8"], vertical: [14.9] },
  { name: "Nicholas Tirado", group: "Younger A", forty: [5.95], shuttle: [8.9], broad: ["6'0"], vertical: [14.6] },
  { name: "Nicholas Toranto", aliases: ["Nicholas Taranto", "Nicholas Toronto"], group: "Younger A", forty: [6.72], shuttle: [7.15], broad: ["4'6"], vertical: [13.4] },
  { name: "Luciano Vargas", group: "Younger A", forty: [8.1], shuttle: [8.62], broad: ["3'8"], vertical: [9.8] },
  { name: "Jaylen Williams", aliases: ["Jaylen Williams"], group: "Younger A", forty: [6.19], shuttle: [7.62], broad: ["6'6"], vertical: [15.1] },

  { name: "Frankie Bacchetta", group: "Younger B", forty: [7.35], shuttle: [6.56], broad: ["6'6"], vertical: [19.9] },
  { name: "Jaymark Bailey", aliases: ["Jamar Bailey"], group: "Younger B", forty: [6.15], shuttle: [6.27], broad: ["6'9"], vertical: [13.8] },
  { name: "Myles Ferro", group: "Younger B", forty: [7.42], shuttle: [6.58], broad: ["3'10"], vertical: [13.0] },
  { name: "Mason Hoey", group: "Younger B", forty: [7.95], shuttle: [6.48], broad: ["6'2"], vertical: [11.7] },
  { name: "Jackson Koczon", group: "Younger B", forty: [6.78], shuttle: [5.78], broad: ["6'2"], vertical: [12.3] },
  { name: "Joseph Mormile", group: "Younger B", forty: [7.63], shuttle: [6.44], broad: ["6'2"], vertical: [10.6] },
  { name: "Michael Moskowitz", group: "Younger B", forty: [7.38], shuttle: [6.3], broad: ["3'2"], vertical: [13.8] },
  { name: "Frankie Muzio", aliases: ["Frank Muzio"], group: "Younger B", forty: [7.47], shuttle: [6.63], broad: ["4'9"], vertical: [12.7] },
  { name: "Paulie Ritorto", aliases: ["Paul Ritorto"], group: "Younger B", forty: [6.47], shuttle: [6.37], broad: ["4'4"], vertical: [13.5] },
  { name: "Jack Shea", aliases: ["John Jack Shea", "John Shea"], group: "Younger B", forty: [8.46], shuttle: [7.28], broad: ["6'2"], vertical: [8.8] },
  { name: "Marwell Vega", aliases: ["Maxwell Vega", "Marvell Vega"], group: "Younger B", forty: [5.41], shuttle: [5.78], broad: ["6'6"], vertical: [16.6] },

  { name: "Jaxon Butts", group: "Younger C", forty: [5.87], shuttle: [5.45], broad: ["6'4"], vertical: [16.2] },
  { name: "Eric Friscia", group: "Younger C", forty: [6.04], shuttle: [5.3], broad: ["7'6"], vertical: [19.5] },
  { name: "Calum Kennett", aliases: ["Callum Kennett"], group: "Younger C", forty: [7.53], shuttle: [6.19], broad: ["4'6"], vertical: [12.7] },
  { name: "Enzo Lorenzo", group: "Younger C", forty: [6.94], shuttle: [5.14], broad: ["6'2"], vertical: [16.2] },
  { name: "Michael Lynch", aliases: ["M Lynch"], group: "Younger C", forty: [6.2], shuttle: [5.54], broad: ["5'0"], vertical: [15.0] },
  { name: "Michael Mucci", group: "Younger C", forty: [6.97], shuttle: [6.18], broad: ["5'0"], vertical: [10.9] },
  { name: "Mason Perseghin", group: "Younger C", forty: [5.75], shuttle: [5.07], broad: ["6'6"], vertical: [15.3] },
  { name: "Reylan Rambert", group: "Younger C", forty: [6.86], shuttle: [6.26], broad: ["3'6"], vertical: [12.4] },
  { name: "Cayson Szaraz", group: "Younger C", forty: [7.1], shuttle: [5.93], broad: ["4'6"], vertical: [12.3] },
  { name: "Anthony Toranto", aliases: ["Anthony Taranto"], group: "Younger C", forty: [6.13], shuttle: [5.41], broad: ["6'2"], vertical: [14.9] },

  { name: "Jack Bialowarczuk", group: "Younger D", forty: [7.37], shuttle: [5.63], broad: ["4'10"], vertical: [12.4] },
  { name: "Bryson Bodnar", group: "Younger D", forty: [7.37], shuttle: [5.21], broad: ["5'2"], vertical: [12.5] },
  { name: "Harley Connors", group: "Younger D", forty: [7.53], shuttle: [6.4], broad: ["3'10"], vertical: [10.3] },
  { name: "Drew Howe", group: "Younger D", forty: [7.47], shuttle: [6.35], broad: ["4'10"], vertical: [10.7] },
  { name: "Derrick Jelinski", group: "Younger D", forty: [6.97], shuttle: [6.09], broad: ["4'4"], vertical: [13.9] },
  { name: "Matt Lamela", aliases: ["Matthew Lamela"], group: "Younger D", forty: [6.85], shuttle: [5.4], broad: ["5'10"], vertical: [14.8] },
  { name: "Daniel Lynch", group: "Younger D", forty: [7.95], shuttle: [6.4], broad: ["3'10"], vertical: [9.9] },
  { name: "Joaquin Marquez", group: "Younger D", forty: [6.435], shuttle: [5.56], broad: ["4'10"], vertical: [13.7] },
  { name: "Vincent Moskowitz", group: "Younger D", forty: [7.06], shuttle: [5.68], broad: ["5'0"], vertical: [14.0] },
  { name: "Jonathan Odriscoll", aliases: ["Jonathan O'Driscoll"], group: "Younger D", forty: [7.3], shuttle: [6.06], broad: ["4'8"], vertical: [12.4] },
  { name: "Melissa Stanner", aliases: ["Melissa Stanner"], group: "Younger D", forty: [7.2], shuttle: [5.93], broad: ["4'8"], vertical: [13.4] },
  { name: "Emmett Standori", aliases: ["Emmett Standeri"], group: "Younger D", forty: [7.26], shuttle: [6.37], broad: ["4'6"], vertical: [10.7] },

  { name: "Joseph Bacz", group: "Younger E", forty: [7.49], shuttle: [5.93], broad: ["5'2"], vertical: [14.16] },
  { name: "Ryan Bagley", group: "Younger E", forty: [7.6], shuttle: [5.3], broad: ["4'10"], vertical: [13.2] },
  { name: "Leo Cammarano", aliases: ["Leo Camarano"], group: "Younger E", forty: [7.33], shuttle: [5.47], broad: ["5'4"], vertical: [13.7] },
  { name: "Marcus Carter", aliases: ["Marcus Carter Jr"], group: "Younger E", forty: [6.75], shuttle: [5.57], broad: ["6'4"], vertical: [14.8] },
  { name: "Rowan Kunsar", aliases: ["Rowan Kumar", "Tome Kunsar"], group: "Younger E", forty: [6.85], shuttle: [6.14], broad: ["4'3"], vertical: [12.1] },
  { name: "Vincent Muzio", group: "Younger E", forty: [6.85], shuttle: [6.52], broad: ["4'2"], vertical: [13.4] },
  { name: "Chase Payne", group: "Younger E", forty: [7.51], shuttle: [5.67], broad: ["5'2"], vertical: [14.6] },
  { name: "Bennett Perseghin", group: "Younger E", forty: [6.65], shuttle: [5.79], broad: ["5'0"], vertical: [14.6] },
  { name: "Jonathan Pitre", group: "Younger E", forty: [8.02], shuttle: [6.09], broad: ["5'0"], vertical: [11.7] },
  { name: "Giovanni Quiles", group: "Younger E", forty: [7.05], shuttle: [5.75], broad: ["5'0"], vertical: [10.3] },
  { name: "Jairon Rodriguez", aliases: ["Jairon Rodrigues"], group: "Younger E", forty: [7.6], shuttle: [5.84], broad: ["4'10"], vertical: [15.3] },
  { name: "Angel Velez", group: "Younger E", forty: [5.81], shuttle: [5.49], broad: ["5'2"], vertical: [11.5] },
  { name: "Mason Wahler", group: "Younger E", forty: [6.47], shuttle: [5.48], broad: ["5'4"], vertical: [16.7] },

  { name: "Chase Bachmann", group: "Younger F", forty: [5.91, 6.59], shuttle: [5.72], broad: ["5'10"], vertical: [18.4] },
  { name: "Noah Bohnert", group: "Younger F", forty: [6.9, 6.06], shuttle: [6.03], broad: ["5'6"], vertical: [13.2] },
  { name: "Keion Brunson", group: "Younger F", forty: [6.33, 6.85], shuttle: [5.59], broad: ["5'10"], vertical: [14.1] },
  { name: "Christopher Judd", group: "Younger F", forty: [6.46, 6.85], shuttle: [5.09], broad: ["6'0"], vertical: [13.4] },
  { name: "Pacey Kennett", aliases: ["Pacey Kenneth"], group: "Younger F", forty: [7.28, 7.08], shuttle: [5.21], broad: ["5'4"], vertical: [14.3] },
  { name: "Jaiden Maynor", group: "Younger F", forty: [6.0, 6.45], shuttle: [5.63], broad: ["6'0"], vertical: [16.1] },
  { name: "Jackson McDaniel", aliases: ["Jackson McDaniels"], group: "Younger F", forty: [5.84, 5.94], shuttle: [4.31], broad: ["6'10"], vertical: [20.2] },
  { name: "Christopher McGuff", aliases: ["Christopher McGough"], group: "Younger F", forty: [7.01, 6.04], shuttle: [5.5], broad: ["5'2"], vertical: [12.4] },
  { name: "Jacob Mercado", group: "Younger F", forty: [6.32, 6.4], shuttle: [5.49], broad: ["6'0"], vertical: [19.1] },
  { name: "Jonathan Miller", group: "Younger F", forty: [7.13], shuttle: [6.1], broad: ["5'6"], vertical: [14.9] },
  { name: "Michael Valori", group: "Younger F", forty: [5.9, 6.31], shuttle: [4.9], broad: ["7'0"], vertical: [18.8] },
  { name: "Jackson Zanghi", group: "Younger F", forty: [6.45, 5.85], shuttle: [5.71], broad: ["6'0"], vertical: [16.0] },

  { name: "Elias Cardenas", group: "Younger G", forty: [7.0], shuttle: [5.32, 5.75], broad: ["5'2"], vertical: [15.8] },
  { name: "Dominick Cusanelli", aliases: ["Dominic Cusanelli"], group: "Younger G", forty: [6.88], shuttle: [5.19, 5.17], broad: ["6'6"], vertical: [12.0] },
  { name: "Mitchell Dudits", group: "Younger G", forty: [7.06], shuttle: [5.56, 5.64], broad: ["6'9"], vertical: [13.1] },
  { name: "Shawn Dyckman", group: "Younger G", forty: [6.19], shuttle: [5.12, 5.3], broad: ["6'0"], vertical: [15.3] },
  { name: "Marco Giocoli", group: "Younger G", forty: [7.17], shuttle: [5.64, 5.81], broad: ["6'6"], vertical: [16.1] },
  { name: "Jason Lennox", group: "Younger G", forty: [7.72], shuttle: [6.03, 6.6], broad: ["5'2"], vertical: [10.1] },
  { name: "Liam Matos", group: "Younger G", forty: [6.29], shuttle: [6.66, 5.91], broad: ["6'0"], vertical: [14.0] },
  { name: "Dominic Minnoia", aliases: ["Dominick Minnoia"], group: "Younger G", forty: [6.44], shuttle: [5.5, 5.38], broad: ["4'6"], vertical: [13.3] },
  { name: "Maximus Munitz", aliases: ["Maximus Munitz"], group: "Younger G", forty: [6.55], shuttle: [5.36, 5.53], broad: ["5'0"], vertical: [11.3] },
  { name: "Liam Tisch", group: "Younger G", forty: [7.0], shuttle: [5.33, 5.67], broad: ["6'2"], vertical: [13.1] },
];
