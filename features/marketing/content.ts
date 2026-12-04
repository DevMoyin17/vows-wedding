import { screen } from "@/lib/invitation/screens";

export const navLinks = [
  { label: "The experience", href: "/#experience" },
  { label: "Designs", href: "/#designs" },
  { label: "Pricing", href: "/#templates" },
  { label: "How it works", href: "/#how-it-works" },
  { label: "FAQ", href: "/#faq" },
];

/** The short promises under the hero. */
export const promises = [
  { icon: "users", title: "No app, no sign-up", copy: "Guests open one link in their browser." },
  {
    icon: "envelope",
    title: "One link for everything",
    copy: "Every event, time, venue and photo.",
  },
  { icon: "heart", title: "RSVP in a tap", copy: "Every reply saved for you." },
  { icon: "image", title: "A beautiful preview", copy: "Your names and photo on WhatsApp." },
];

/** What a guest sees, in the order they see it (real screens). */
export const journey = [
  {
    number: "01",
    title: "The opening",
    copy: "On Signature, your guests tap the link and break a wax seal pressed with your initials. On Luxe, a full-screen 3D envelope opens in the colours of your design.",
    screen: screen("luxe-opening"),
    alt: "The Luxe opening: a wine velvet envelope with a gold wax seal",
  },
  {
    number: "02",
    title: "The invitation",
    copy: "Your names, your families and your portrait, on one card that feels like your wedding.",
    screen: screen("signature-card"),
    alt: "The Signature invitation card with the couple's portrait",
  },
  {
    number: "03",
    title: "The day",
    copy: "A live countdown, your story, and every ceremony on a timeline with directions and calendar.",
    screen: screen("signature-countdown"),
    alt: "A live countdown over the couple's photograph",
  },
  {
    number: "04",
    title: "The reply",
    copy: "Guests RSVP in seconds from their phone. You always know who is coming and how many seats.",
    screen: screen("signature-rsvp"),
    alt: "The RSVP card",
  },
];

/** The three templates; each one is a tier (see `packages`). */
export type Template = {
  slug: "essential" | "signature" | "luxe";
  name: string;
  price: string;
  /** [background, ink, accent] for the cover */
  palette: [string, string, string];
  /** A live demo of the template. */
  demo: string;
};

export const templates: Template[] = [
  {
    slug: "essential",
    name: "Essential",
    price: "₦10,000",
    palette: ["#f5f2eb", "#1f1e1b", "#7f927a"],
    demo: "/demo-essential",
  },
  {
    slug: "signature",
    name: "Signature",
    price: "₦20,000",
    palette: ["#f6efe4", "#a9542b", "#b8935a"],
    demo: "/demo-signature",
  },
  {
    slug: "luxe",
    name: "Luxe",
    price: "₦35,000",
    palette: ["#2a0b14", "#f5eedd", "#c9a961"],
    demo: "/demo-luxe",
  },
];

export const steps = [
  {
    number: "1",
    title: "Choose your package",
    copy: "Essential, Signature or Luxe. Your package decides your sections, your opening and which designs you can pick.",
  },
  {
    number: "2",
    title: "Pick your design",
    copy: "Seven invitations, each its own world. Choose one and claim your address, like ada-and-tobi.",
  },
  {
    number: "3",
    title: "Make it yours",
    copy: "Add your names, ceremonies, story, photographs and music, section by section, with a live preview. Send a private preview to family.",
  },
  {
    number: "4",
    title: "Pay and go live",
    copy: "Pay once, by card, transfer or USSD. Your invitation goes live at its own address, ready to share on WhatsApp.",
  },
];

/**
 * The three packages. Each feature line is concrete; `soon` marks a line
 * that has not shipped yet (shown with a "Coming soon" tag). The page shows
 * prices from the database (admins edit them); `price` is the fallback.
 */
export type PackageFeature = { text: string; soon?: boolean };

export type Package = {
  slug: "essential" | "signature" | "luxe";
  name: string;
  price: string;
  description: string;
  badge?: string;
  features: PackageFeature[];
  cta: string;
};

export const packages: Package[] = [
  {
    slug: "essential",
    name: "Essential",
    price: "₦10,000",
    description: "A beautiful invitation with everything your guests need.",
    features: [
      { text: "2 designs: Modern Royalty and Garden Romance" },
      { text: "Opens straight onto your invitation, with no opening to wait through" },
      { text: "Your names, families, portrait and wedding date" },
      { text: "A live countdown to the big day" },
      { text: "Your day as a timeline, with times and venues" },
      { text: "One-tap “Add to calendar” for every event" },
      { text: "RSVP from any phone, with no app or sign-up" },
      { text: "Your own dashboard: edit every section with a live preview" },
      { text: "Your own colours: pick any with a colour picker or colour code" },
      { text: "See who’s coming as replies arrive" },
      { text: "Your own address, a WhatsApp-ready link and a QR code" },
    ],
    cta: "Choose Essential",
  },
  {
    slug: "signature",
    name: "Signature",
    price: "₦20,000",
    description: "Your full story, told beautifully.",
    badge: "Most popular",
    features: [
      { text: "Everything in Essential" },
      { text: "5 designs, adding Heirloom Lace, Watercolour Coast and Terracotta & Gold" },
      { text: "An animated card opening, sealed with your initials" },
      { text: "“Our Love Story” chapters with your photos" },
      { text: "A gallery of up to 4 photographs guests can open full-screen" },
      { text: "Your song in the background: pick from our song library or upload your own" },
      { text: "Google Maps directions to every venue" },
      { text: "Dress code with your colour code of up to 3 colours" },
      { text: "Your own welcome and thank-you messages" },
      { text: "Fuller replies in your dashboard: seats, messages and filters" },
    ],
    cta: "Choose Signature",
  },
  {
    slug: "luxe",
    name: "Luxe",
    price: "₦35,000",
    description: "The complete cinematic experience.",
    features: [
      { text: "Everything in Signature" },
      { text: "All 7 designs, including Velvet Vows and Midnight Editorial" },
      { text: "A full-screen 3D envelope opening, sealed with your monogram in wax" },
      { text: "A gallery with no photo limit" },
      { text: "A personal link for every guest, greeted by name with seats reserved" },
      { text: "Guest list management: import, groups and seat limits" },
      { text: "Send each guest their invitation on WhatsApp in one tap" },
      { text: "Attendance reports you can download" },
      { text: "Priority design support from the VOWS team" },
    ],
    cta: "Choose Luxe",
  },
];

export const faqs = [
  {
    q: "How long does it take to create my invitation?",
    a: "Minutes. Choose your package and design, fill in your details with a live preview, and go live when you are happy. Add your story, photographs and music whenever you like.",
  },
  {
    q: "When and how do I pay?",
    a: "Once, when you go live. You build and preview for free. Payment is by card, bank transfer or USSD through Bachs, our payment partner; VOWS never sees your card details.",
  },
  {
    q: "Can I edit my invitation after it goes live?",
    a: "Yes, as often as you like. Your edits stay in your draft until you press “Publish changes”, and your link stays the same.",
  },
  {
    q: "Can I upgrade my package later?",
    a: "Yes. Move up to Signature or Luxe from your dashboard and pay only the difference. Your content and your link stay the same.",
  },
  {
    q: "How do guests RSVP?",
    a: "Guests reply from the invitation on their phone, with no app or sign-up. Every reply appears in your dashboard; on Luxe each guest gets a personal link with their name and seats.",
  },
  {
    q: "Do my guests need an app or an account?",
    a: "No. Guests open a link in their browser. There is nothing to download and no account to create.",
  },
  {
    q: "How long does my invitation stay online?",
    a: "Until 10 days after your last event. It is then archived: guests no longer see it, and you keep your replies and guest list. If your date changes, update it and the archive date moves with it.",
  },
  {
    q: "Can I get a refund?",
    a: "If your invitation cannot go live because of a problem on our side, we refund you in full. For anything else, message us; the details are in our terms.",
  },
  {
    q: "Do you offer custom domains or bespoke designs?",
    a: "Yes, as additional services. Message us on WhatsApp with what you have in mind and we will put together a quote.",
  },
];

export const CONTACT_WHATSAPP = "https://wa.me/2349035517399";
