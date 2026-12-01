import type { Metadata } from "next";
import { SimplePage } from "@/features/marketing/SimplePage";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <SimplePage
      title="Privacy policy"
      intro="We only collect the details needed to create and manage your invitation, reply to enquiries and process payments. Your guest list and RSVP data stay private to you and VOWS."
      note="The full policy is being prepared for launch. For any privacy request, message us on WhatsApp."
    />
  );
}
