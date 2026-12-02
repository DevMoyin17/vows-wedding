import type { Metadata } from "next";
import { InvitationEnded } from "@/features/guest/components/InvitationEnded";
import "@/features/guest/styles/tokens.css";
import "@/features/guest/styles/base.css";
import "@/features/guest/styles/scenes.css";

/**
 * Shown by the proxy (with status 410) for archived invitations; see proxy.ts.
 * Static, so it is served instantly with the proxy's 410 status.
 */
export const metadata: Metadata = {
  title: "This celebration has passed",
  robots: { index: false, follow: false },
};

export default function InvitationEndedPage() {
  return <InvitationEnded />;
}
