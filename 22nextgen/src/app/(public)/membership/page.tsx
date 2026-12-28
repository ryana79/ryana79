import Link from "next/link";
import { PageHero, Section } from "@/components/site/section";
export const metadata = { title: "Free family tools" };
export default function Free() {
  return (
    <>
      <PageHero
        eyebrow="For families"
        title="Free athlete tools"
        description="Explore verified results and approved profiles for free. Event fees are listed separately on each event page."
      />
      <Section>
        <div className="flex flex-wrap gap-6 text-sky-300">
          <Link href="/athletes">Find an athlete →</Link>
          <Link href="/combine-results">Compare results →</Link>
          <Link href="/events">Browse events →</Link>
        </div>
      </Section>
    </>
  );
}
