import type { Metadata } from "next";
import { SimplePage } from "@/features/marketing/SimplePage";

export const metadata: Metadata = { title: "Terms of service" };

export default function TermsPage() {
  return (
    <SimplePage
      title="Terms of service"
      intro="VOWS creates digital wedding invitations. Each invitation is licensed for one wedding and one couple. Payments are one-time unless an additional service is agreed separately."
      note="The full terms are being prepared for launch. For questions about an order, message us on WhatsApp."
    />
  );
}
