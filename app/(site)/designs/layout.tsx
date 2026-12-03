import type { Metadata } from "next";
import "@/features/guest/styles";

export const metadata: Metadata = {
  title: "Design preview",
  robots: { index: false, follow: false },
};

/** A design previewed with the demo couple, drawn with the guest styles. */
export default function DesignPreviewLayout({ children }: { children: React.ReactNode }) {
  return children;
}
