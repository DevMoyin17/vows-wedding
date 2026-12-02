import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/features/marketing/LegalPage";
import { CONTACT_WHATSAPP } from "@/features/marketing/content";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "How VOWS collects, uses and protects the personal data of couples and their guests.",
};

const sections: LegalSection[] = [
  {
    id: "who",
    title: "Who we are",
    body: (
      <p>
        VOWS (“we”, “us”) makes digital wedding invitations in Nigeria. For the personal data
        described here we are the data controller under the Nigeria Data Protection Act 2023 (NDPA).
        For guests&apos; details that couples add to VOWS, the couple decides why they are collected
        and we process them on the couple&apos;s behalf.
      </p>
    ),
  },
  {
    id: "collect",
    title: "What we collect",
    body: (
      <>
        <p>
          <strong>From couples (account holders):</strong>
        </p>
        <ul>
          <li>Your email address, name and password (the password is stored only as a hash).</li>
          <li>
            Everything you add to your invitation: names, families, dates, venues, your story,
            photographs, music, messages and colour choices.
          </li>
          <li>
            Payment records: the package, amount, date and the reference from our payment partner.
            We never receive or store your card or bank details.
          </li>
        </ul>
        <p>
          <strong>About guests:</strong>
        </p>
        <ul>
          <li>
            On Luxe, the guest list a couple creates: each guest&apos;s name, phone number, group
            and number of seats.
          </li>
          <li>
            Replies (RSVPs): the name, phone number, whether they are coming, how many seats and an
            optional note.
          </li>
        </ul>
        <p>
          <strong>Automatically:</strong> basic technical data needed to run the service securely,
          such as your browser type and IP address in server logs, and a session cookie that keeps
          you signed in. We do not use advertising cookies or sell data.
        </p>
      </>
    ),
  },
  {
    id: "use",
    title: "How we use it, and why we may",
    body: (
      <ul>
        <li>
          <strong>To provide the service</strong> you sign up for: build, preview, publish and host
          your invitation, collect replies and show them to you (performance of a contract).
        </li>
        <li>
          <strong>To take payment</strong> and keep financial records (contract and legal
          obligation).
        </li>
        <li>
          <strong>To send service emails</strong>: verifying your address, password resets, receipts
          and important changes (contract).
        </li>
        <li>
          <strong>To keep VOWS safe</strong>: preventing fraud and abuse, and fixing problems
          (legitimate interests).
        </li>
        <li>
          <strong>Guests&apos; details</strong> are used only to show the invitation to that guest,
          record their reply and show it to the couple who invited them.
        </li>
      </ul>
    ),
  },
  {
    id: "guests",
    title: "Guests’ phone numbers and replies",
    body: (
      <>
        <p>
          When you add guests or send invitations, you confirm that you have a relationship with
          those people and that they would expect to hear from you about your wedding. Use their
          numbers only for your wedding; VOWS never messages your guests for marketing.
        </p>
        <p>
          Guests see only their own reply. Only the couple (and VOWS staff, when helping with a
          problem) can see the full list. A guest who wants their details removed can ask the
          couple, or contact us directly.
        </p>
      </>
    ),
  },
  {
    id: "share",
    title: "Who we share it with",
    body: (
      <>
        <p>We use a small number of trusted providers to run VOWS:</p>
        <ul>
          <li>Supabase, for our database, sign-in and file storage.</li>
          <li>Vercel, to host the website.</li>
          <li>Bachs, our payment partner, which processes payments under its own policies.</li>
          <li>Zoho ZeptoMail, to send service emails.</li>
        </ul>
        <p>
          They may store data outside Nigeria. Where they do, we rely on the safeguards the NDPA
          allows, such as contractual protections. We share data with authorities only when the law
          requires it.
        </p>
      </>
    ),
  },
  {
    id: "keep",
    title: "How long we keep it",
    body: (
      <ul>
        <li>
          Invitations are archived 10 days after the last event: guests can no longer open them, but
          you keep your replies and guest list in your dashboard.
        </li>
        <li>
          Your account and invitations stay until you ask us to delete them. When you do, we delete
          them, with their photographs, guest lists and replies, within 30 days.
        </li>
        <li>Payment records are kept for as long as tax and accounting laws require.</li>
      </ul>
    ),
  },
  {
    id: "rights",
    title: "Your rights",
    body: (
      <>
        <p>
          Under the NDPA you can ask to see the personal data we hold about you, correct it, delete
          it, receive a copy, object to or restrict how we use it, and withdraw consent where we
          rely on it. You can correct most things yourself in your dashboard.
        </p>
        <p>
          To use these rights,{" "}
          <a href={CONTACT_WHATSAPP} target="_blank" rel="noreferrer">
            message us on WhatsApp
          </a>
          . We reply within 30 days. You may also complain to the Nigeria Data Protection
          Commission.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "Security",
    body: (
      <p>
        Data is encrypted in transit, access is limited to the couple who owns each invitation and
        to VOWS staff who need it, and every staff change is recorded. No system is perfectly
        secure; if a breach affects you, we will tell you and the regulator as the law requires.
      </p>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: (
      <p>
        VOWS accounts are for adults. Couples may list children as guests; please share only what is
        needed for the invitation.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p>
        We will update this page when our practices change and, for significant changes, tell
        account holders by email. See also our <Link href="/terms">terms</Link>.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      updated="2 December 2026"
      intro={
        <p>
          This policy explains what personal data VOWS collects from couples and their guests, why,
          and the choices you have. In short: we collect what is needed to make and share your
          invitation, we never sell it, and your guest list is private to you.
        </p>
      }
      sections={sections}
    />
  );
}
