import { z } from "zod";

export const positions = ["QB","RB","WR","TE","OL","DL","LB","DB","K","P","ATH"] as const;
export const sizes = ["YS","YM","YL","YXL","S","M","L","XL","2XL","3XL"] as const;
const name = z.string().trim().min(2).max(100).regex(/^[\p{L}\p{M} .'’-]+$/u);
export const registration = z.object({
  athlete: name, guardian: name, email: z.email().max(254),
  phone: z.string().trim().regex(/^\+?[\d ().-]{10,24}$/).refine(v => /^1?\d{10}$/.test(v.replace(/\D/g,""))),
  grade: z.number().int().min(2).max(12), position: z.enum(positions), shirt: z.enum(sizes),
  division: z.number().int().min(1).max(5), waiver: z.literal(true), media: z.boolean().default(false),
  version: z.string().length(64), quote: z.union([z.literal(6500),z.literal(7900)])
});
export type Availability = {
  divisions: {division:number; name:string; grades:number[]; remaining:number; early:number}[];
  waiver:string; version:string; live:boolean;
};
