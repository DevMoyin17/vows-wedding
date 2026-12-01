import type { Metadata } from "next";
import { InvitationNotFound } from "@/features/guest/components/InvitationNotFound";
import "@/features/guest/styles/tokens.css";
import "@/features/guest/styles/base.css";
import "@/features/guest/styles/scenes.css";

/**
 * Target of the proxy's 404 rewrite for unknown invitation URLs (see proxy.ts).
 * Static, so it is served instantly with the proxy's 404 status.
 */
export const metadata: Metadata = {
  title: "Invitation not found",
  robots: { index: false, follow: false },
};

export default function InvitationNotFoundPage() {
  return <InvitationNotFound />;
}
