import type { Metadata } from "next";
import "@/features/guest/styles";

export const metadata: Metadata = {
  title: "Preview",
  robots: { index: false, follow: false },
};

/** The couple's private preview of their draft, drawn with the guest styles. */
export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return children;
}
