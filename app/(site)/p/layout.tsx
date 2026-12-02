import type { Metadata } from "next";
import "@/features/guest/styles";

export const metadata: Metadata = {
  title: "Preview",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** A couple's draft shared by private link, drawn with the guest styles. */
export default function SharedPreviewLayout({ children }: { children: React.ReactNode }) {
  return children;
}
