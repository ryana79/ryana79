import { describe, expect, it } from "vitest";
import { ICED_OUT, ICED_OUT_SIGNUP_URL } from "@/lib/events/iced-out";

describe("ICED OUT campaign", () => {
  it("points signup at the official Jotform and ships both flyer assets", () => {
    expect(ICED_OUT.signupUrl).toBe(ICED_OUT_SIGNUP_URL);
    expect(ICED_OUT.signupUrl).toMatch(/^https:\/\/form\.jotform\.com\/263376355201050$/);
    expect(ICED_OUT.programImage.src).toBe("/promo/iced-out/program.jpg");
    expect(ICED_OUT.programImage.width).toBe(1199);
    expect(ICED_OUT.programImage.height).toBe(1312);
    expect(ICED_OUT.heroImage.src).toBe("/promo/iced-out/backs-flyer.jpg");
    expect(ICED_OUT.heroDesktop.src).toBe("/promo/iced-out/hero-desktop.jpg");
    expect(ICED_OUT.heroMobile.src).toBe("/promo/iced-out/hero-mobile.jpg");
    expect(ICED_OUT.heroDesktop.src).not.toMatch(/runner/);
    expect(ICED_OUT.scheduleImage.src).toBe("/promo/iced-out/schedule.jpg");
    expect(ICED_OUT.sessions).toHaveLength(4);
  });
});
