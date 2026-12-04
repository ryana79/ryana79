"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createWinterCombineDraftEvent } from "@/lib/actions/admin/audit";
import { adminBtn } from "./ui";

export function WinterCombineDraftButton({
  existingEventId,
  variant = "secondary",
}: {
  existingEventId?: string | null;
  variant?: keyof typeof adminBtn;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();

  if (existingEventId) {
    return (
      <button
        type="button"
        onClick={() => router.push(`/admin/events/${existingEventId}`)}
        className={adminBtn[variant]}
      >
        <CalendarPlus className="size-4" />
        Edit Winter Combine Draft
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await createWinterCombineDraftEvent();
          if (!res.ok) {
            toast.error(res.error);
            return;
          }
          toast.success(
            res.data.alreadyExists
              ? "Winter Combine event already exists — opening editor."
              : "Created FREE Winter Combine (Dec 30–31, 2026) draft event. Add venue, address, and Jotform URL before publishing.",
          );
          router.push(`/admin/events/${res.data.id}`);
        })
      }
      className={adminBtn[variant]}
    >
      {pending ? <Loader2 className="size-4 animate-spin" /> : <CalendarPlus className="size-4" />}
      Create FREE Winter Combine (Dec 30–31) Draft
    </button>
  );
}
