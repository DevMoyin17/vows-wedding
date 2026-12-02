import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/features/marketing/LegalPage";
import { CONTACT_WHATSAPP } from "@/features/marketing/content";

export const metadata: Metadata = {
  title: "Terms of service",
  description: "The terms for creating, paying for and sharing a VOWS wedding invitation.",
};

const sections: LegalSection[] = [
  {
    id: "service",
    title: "The service",
    body: (
      <p>
        VOWS lets couples create a digital wedding invitation, share it with guests and collect
        their replies. You build and preview your invitation for free and pay once, when you go
        live. By creating an account you agree to these terms and to our{" "}
        <Link href="/privacy">privacy policy</Link>.
      </p>
    ),
  },
  {
    id: "account",
    title: "Your account",
    body: (
      <ul>
        <li>You must be 18 or older and give a real email address.</li>
        <li>Keep your password private; you are responsible for what happens in your account.</li>
        <li>Tell us straight away if you think someone else has used it.</li>
      </ul>
    ),
  },
  {
    id: "packages",
    title: "Packages and prices",
    body: (
      <>
        <p>
          Each invitation has a package (Essential, Signature or Luxe). The package decides the
          designs, sections and features available, as shown on our pricing section. Prices are in
          Nigerian naira and shown before you pay; they may change for future purchases, never for
          one you have already made.
        </p>
        <p>
          A package is bought once per invitation. You can upgrade later by paying the difference
          between your new and your current package. You cannot move to a lower package after
          paying.
        </p>
      </>
    ),
  },
  {
    id: "payment",
    title: "Payment",
    body: (
      <p>
        Payments are processed by our payment partner, Bachs, by card, bank transfer or USSD. Your
        invitation goes live once Bachs confirms the payment. We do not receive or store your card
        or bank details.
      </p>
    ),
  },
  {
    id: "refunds",
    title: "Refunds",
    body: (
      <ul>
        <li>
          If your invitation cannot go live, or stops working, because of a problem on our side that
          we cannot fix within a reasonable time, we refund you in full.
        </li>
        <li>If you were charged twice or the wrong amount, we refund the difference.</li>
        <li>
          Otherwise, because your invitation is delivered digitally and immediately, payments are
          not refundable once it has gone live. Message us and we will always look at your situation
          fairly.
        </li>
        <li>Refunds go back through Bachs to the method you paid with.</li>
      </ul>
    ),
  },
  {
    id: "content",
    title: "Your content",
    body: (
      <>
        <p>
          You keep ownership of everything you add: words, photographs and music. You give VOWS
          permission to store it, display it to the people you share your invitation with and make
          the copies needed to run the service.
        </p>
        <p>You confirm that you have the right to use what you upload, and that it:</p>
        <ul>
          <li>does not infringe anyone&apos;s copyright, privacy or other rights;</li>
          <li>is not unlawful, hateful, sexually explicit, or harassing;</li>
          <li>is not used to deceive guests or collect their information for other purposes.</li>
        </ul>
        <p>
          We may take an invitation offline if it breaks these rules or the law, and will tell you
          why.
        </p>
      </>
    ),
  },
  {
    id: "guests",
    title: "Your guests",
    body: (
      <p>
        You are responsible for the guest details you add and for how you contact your guests. Only
        add people you are genuinely inviting, and use their details only for your wedding. See our{" "}
        <Link href="/privacy#guests">privacy policy</Link> for how guest data is handled.
      </p>
    ),
  },
  {
    id: "online",
    title: "How long your invitation stays online",
    body: (
      <p>
        A live invitation stays online until 10 days after its last event. It is then archived:
        guests can no longer open it, and you keep your replies and guest list in your dashboard. If
        your date changes, update it and the archive date moves with it.
      </p>
    ),
  },
  {
    id: "availability",
    title: "Availability",
    body: (
      <p>
        We work hard to keep VOWS available and your invitation working, but we cannot promise it
        will never be interrupted, for example during maintenance or a provider outage. We will fix
        problems on our side as quickly as we can.
      </p>
    ),
  },
  {
    id: "liability",
    title: "Our responsibility to you",
    body: (
      <p>
        Nothing in these terms limits rights you have under Nigerian consumer protection law. Beyond
        those, our total responsibility to you for any claim about an invitation is limited to the
        amount you paid for it, and we are not responsible for indirect losses, such as a guest
        missing an event because of information entered in the invitation.
      </p>
    ),
  },
  {
    id: "ending",
    title: "Ending your account",
    body: (
      <p>
        You can ask us to delete your account at any time. We may suspend or close an account that
        seriously or repeatedly breaks these terms. Payments already made are handled under
        “Refunds” above.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes and the law",
    body: (
      <>
        <p>
          We may update these terms; for significant changes we will tell account holders by email
          before they apply. These terms are governed by the laws of the Federal Republic of
          Nigeria.
        </p>
        <p>
          Questions or complaints:{" "}
          <a href={CONTACT_WHATSAPP} target="_blank" rel="noreferrer">
            message us on WhatsApp
          </a>
          .
        </p>
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of service"
      updated="2 December 2026"
      intro={
        <p>
          These terms cover creating, paying for and sharing a VOWS invitation. They are written to
          be read: if anything is unclear, ask us.
        </p>
      }
      sections={sections}
    />
  );
}
