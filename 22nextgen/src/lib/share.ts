import { BRAND } from "./site";

export const defaultShareImage = {
  url: "/next-gen-share.jpg",
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "22 NEXT GEN — New Jersey youth football. The future starts here.",
};

export const icedOutShareImage = {
  ...defaultShareImage,
  url: "/iced-out-share.jpg",
  alt: "22 NEXT GEN ICED OUT — 8-week football program in Monroe, NJ, January 9 to February 28, 2027.",
};

export const socialDefaults = {
  siteName: BRAND.name,
  type: "website" as const,
  images: [defaultShareImage],
};
