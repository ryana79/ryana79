import type { Metadata } from "next";
import { Compass, Gauge, ShieldCheck, Trophy } from "lucide-react";
import { PageHero, Section, SectionHeader } from "@/components/site/section";
import { ButtonLink } from "@/components/site/btn";
import { ICED_OUT } from "@/lib/events/iced-out";

export const metadata: Metadata = { title: "About", description: "22 NEXT GEN, powered by 22 Fitness LLC, creates New Jersey youth football events, athlete exposure and measurable development.", alternates: { canonical: "/about" } };

const PILLARS = [
  { icon: Trophy, title: "Compete", text: "Combines and showcases that put young athletes in a real competitive, measured environment." },
  { icon: Gauge, title: "Develop", text: "Standardized testing and verified results so athletes can see progress over time." },
  { icon: Compass, title: "Get Discovered", text: "An athlete directory where approved profiles carry verified, context-rich information." },
  { icon: ShieldCheck, title: "Protect", text: "A youth-first privacy model: profiles are private until parents consent and staff approve." },
];

export default function AboutPage() {
  return (
    <>
      <PageHero eyebrow="About 22 NEXT GEN" title="Youth football in New Jersey" description="We run football training, showcases and combines where young athletes practice skills and measure speed, agility and jumping ability. Families can look up verified results after testing.">
        <div className="flex flex-wrap gap-3">
          <ButtonLink href={ICED_OUT.signupUrl} external>Register for ICED OUT</ButtonLink>
          <ButtonLink href="/combine-results" variant="outline">View results</ButtonLink>
          <ButtonLink href="/contact" variant="ghost">Contact us</ButtonLink>
        </div>
      </PageHero>
      <Section className="!pt-12">
        <SectionHeader eyebrow="What we do" title="Built for athletes and families" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{PILLARS.map((p) => <div key={p.title} className="card-surface p-6"><p.icon className="mb-4 size-7 text-brand" /><h3 className="font-display text-2xl font-extrabold uppercase">{p.title}</h3><p className="mt-2 text-sm text-white/60">{p.text}</p></div>)}</div>
      </Section>
    </>
  );
}
