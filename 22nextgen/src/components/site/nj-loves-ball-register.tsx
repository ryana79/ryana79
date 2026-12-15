"use client";

import { useMemo, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Field } from "@/components/forms/field";
import { Btn } from "@/components/site/btn";
import { submitInquiry } from "@/lib/actions/public-forms";
import { trackEvent } from "@/lib/analytics";
import {
  NJ_LOVES_BALL_DIVISIONS,
  NJ_LOVES_BALL_SLUG,
  type NjLovesBallDivisionId,
  divisionById,
} from "@/lib/events/nj-loves-ball";

const schema = z.object({
  name: z.string().trim().min(1, "Enter the parent or guardian name.").max(160),
  email: z.string().trim().email("Enter a valid email address.").max(254),
  town: z.string().trim().max(120).optional().or(z.literal("")),
  division: z.enum(["youth", "middle", "high"], { error: "Choose a division." }),
  grade: z.string().trim().max(40).optional().or(z.literal("")),
  website: z.string().max(0).optional().or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

const GRADES_BY_DIVISION: Record<NjLovesBallDivisionId, number[]> = {
  youth: [2, 3, 4, 5],
  middle: [6, 7, 8],
  high: [9, 10, 11, 12],
};

export function NjLovesBallRegister({ initialDivision }: { initialDivision?: NjLovesBallDivisionId }) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState<{ division: string; checkIn: string } | null>(null);
  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      town: "",
      division: initialDivision ?? "youth",
      grade: "",
      website: "",
    },
  });

  const selected = watch("division");
  const grades = useMemo(() => GRADES_BY_DIVISION[selected] ?? [], [selected]);
  const division = divisionById(selected);

  const onSubmit = (values: FormValues) =>
    start(async () => {
      const picked = divisionById(values.division);
      if (!picked) {
        setError("division", { message: "Choose a division." });
        return;
      }
      if (values.grade) {
        const gradeNum = Number(values.grade);
        if (!GRADES_BY_DIVISION[values.division].includes(gradeNum)) {
          setError("grade", { message: `Choose a grade in ${picked.grades}.` });
          return;
        }
      }
      const interest = `NJ Loves Ball · ${picked.name} (${picked.grades})`;
      const message = [
        `Event: NJ Loves Ball (/events/${NJ_LOVES_BALL_SLUG})`,
        `Division intent: ${picked.name}`,
        `Session: ${picked.session}`,
        `Capacity target: ${picked.capacity}`,
        values.grade ? `Athlete grade: ${values.grade}` : "Athlete grade: not provided",
        values.town ? `Town: ${values.town}` : "Town: not provided",
        "Request: notify when official registration / waitlist opens. No payment collected.",
      ].join("\n");

      const res = await submitInquiry({
        kind: "contact",
        name: values.name,
        email: values.email,
        organization: values.town || "",
        phone: "",
        message,
        interest,
        website: values.website || "",
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      trackEvent("registration_click", {
        event_slug: NJ_LOVES_BALL_SLUG,
        event_type: "showcase",
        location: "nj_loves_ball_interest",
        division: values.division,
      });
      setDone({ division: picked.name, checkIn: picked.checkIn });
    });

  if (done) {
    return (
      <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-emerald-100 sm:p-6">
        <CheckCircle2 className="mb-2 size-6 text-emerald-300" />
        <p className="font-medium">You are on the {done.division} interest list.</p>
        <p className="mt-2 text-sm text-emerald-100/85">
          We will email the parent or guardian when official registration opens for that division, including capacity or waitlist status,
          check-in around {done.checkIn}, waiver, and media consent steps.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <div className="hidden" aria-hidden="true">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" {...register("website")} />
        </label>
      </div>

      <fieldset>
        <legend className="text-sm font-medium text-white/85">
          Division <span className="text-[#fb7185]">*</span>
        </legend>
        <div className="mt-2 grid gap-2">
          {NJ_LOVES_BALL_DIVISIONS.map((item) => (
            <label
              key={item.id}
              className="flex cursor-pointer items-start gap-3 rounded-lg border border-white/12 px-3 py-2.5 text-sm has-[:checked]:border-[#e11d48]/55 has-[:checked]:bg-[#e11d48]/10"
            >
              <input type="radio" value={item.id} className="mt-1 size-4 accent-[#e11d48]" {...register("division")} />
              <span>
                <span className="font-semibold">{item.name}</span>
                <span className="mt-0.5 block text-xs text-white/55">
                  {item.grades} · {item.session} · {item.capacity} athlete capacity
                </span>
              </span>
            </label>
          ))}
        </div>
        {errors.division?.message ? (
          <p role="alert" className="mt-1 text-xs text-red-300">
            {errors.division.message}
          </p>
        ) : null}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Parent or guardian name" htmlFor="nlb-name" error={errors.name?.message} required>
          <input id="nlb-name" autoComplete="name" className="field" {...register("name")} />
        </Field>
        <Field label="Parent or guardian email" htmlFor="nlb-email" error={errors.email?.message} required>
          <input id="nlb-email" type="email" autoComplete="email" className="field" {...register("email")} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Athlete grade" htmlFor="nlb-grade" error={errors.grade?.message} hint={division ? `Optional · ${division.grades}` : "Optional"}>
          <select id="nlb-grade" className="field" defaultValue="" {...register("grade")}>
            <option value="">Skip for now</option>
            {grades.map((grade) => (
              <option key={grade} value={String(grade)}>
                Grade {grade}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Town" htmlFor="nlb-town" error={errors.town?.message} hint="Optional">
          <input id="nlb-town" autoComplete="address-level2" className="field" {...register("town")} />
        </Field>
      </div>

      <p className="text-xs text-white/45">
        Use a parent or guardian email. Do not include a child&apos;s full name or other sensitive details here. Official registration with
        waiver and media consent opens separately — no payment is collected on this interest form.
      </p>

      <Btn type="submit" disabled={pending} className="w-full bg-[#e11d48] shadow-[0_12px_32px_-14px_rgba(225,29,72,0.85)] hover:bg-[#9f1239] sm:w-auto">
        {pending ? <Loader2 className="size-4 animate-spin" /> : null}
        Submit division interest
      </Btn>
    </form>
  );
}
