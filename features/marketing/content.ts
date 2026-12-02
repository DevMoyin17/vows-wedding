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
    copy: "Your guests tap the link and break a wax seal pressed with your initials. On Luxe, a 3D velvet envelope opens.",
    screen: "/assets/marketing/screens/luxe-opening.webp",
    alt: "The Luxe opening: a wine velvet envelope with a gold wax seal",
  },
  {
    number: "02",
    title: "The invitation",
    copy: "Your names, your families and your portrait, on one card that feels like your wedding.",
    screen: "/assets/marketing/screens/signature-card.webp",
    alt: "The Signature invitation card with the couple's portrait",
  },
  {
    number: "03",
    title: "The day",
    copy: "A live countdown, your story, and every ceremony on a timeline with directions and calendar.",
    screen: "/assets/marketing/screens/signature-countdown.webp",
    alt: "A live countdown over the couple's photograph",
  },
  {
    number: "04",
    title: "The reply",
    copy: "Guests RSVP in seconds from their phone. You always know who is coming and how many seats.",
    screen: "/assets/marketing/screens/signature-rsvp.webp",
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
    demo: "/i/demo-essential",
  },
  {
    slug: "signature",
    name: "Signature",
    price: "₦20,000",
    palette: ["#f6efe4", "#a9542b", "#b8935a"],
    demo: "/i/demo-signature",
  },
  {
    slug: "luxe",
    name: "Luxe",
    price: "₦35,000",
    palette: ["#2a0b14", "#f5eedd", "#c9a961"],
    demo: "/i/demo-luxe",
  },
];

export const steps = [
  {
    number: "1",
    title: "Choose a design",
    copy: "Pick the world your story lives in, then preview the real invitation before you pay.",
  },
  {
    number: "2",
    title: "Personalise your invitation",
    copy: "Add your names, families, ceremonies, story, photographs and music.",
  },
  {
    number: "3",
    title: "Add your details and photos",
    copy: "Every venue, time, direction and favourite photograph, in one place.",
  },
  {
    number: "4",
    title: "Share with your guests",
    copy: "Send one beautiful link. No apps, no downloads, no paper.",
  },
];

/**
 * The three templates are the three tiers. Each feature line is concrete;
 * `soon` marks lines that need the couple dashboard (phase 3) and are shown
 * with a "Coming soon" tag until it ships.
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
      { text: "An elegant animated card opening" },
      { text: "Your names, families and wedding date" },
      { text: "A live countdown to the big day" },
      { text: "Your day as a timeline, with times and venues" },
      { text: "One-tap “Add to calendar” for every event" },
      { text: "RSVP from any phone, with no app or sign-up" },
      { text: "See who’s coming in your dashboard", soon: true },
      { text: "One link to share, with a beautiful WhatsApp preview" },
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
      { text: "“Our Love Story” chapters with your photos" },
      { text: "A photo gallery guests can open full-screen" },
      { text: "Your song playing in the background" },
      { text: "Google Maps directions to every venue" },
      { text: "Dress code with your colour palette" },
      { text: "Your own welcome and thank-you messages" },
      { text: "RSVP tracking: who’s coming, seats and messages", soon: true },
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
      { text: "A 3D envelope opening, sealed with your monogram in wax" },
      { text: "Your own colours across the whole invitation" },
      { text: "A personal link for every guest: greeted by name, seats reserved" },
      { text: "Guest list management: import, groups and seat limits", soon: true },
      { text: "Send each guest their invitation on WhatsApp in one tap", soon: true },
      { text: "Attendance reports you can download", soon: true },
      { text: "Priority design support from the VOWS team" },
    ],
    cta: "Choose Luxe",
  },
];

export const faqs = [
  {
    q: "How long does it take to create my invitation?",
    a: "Once we have your details and photographs, most invitations are ready for review within 3–5 working days. Signature and Luxe designs may take a little longer.",
  },
  {
    q: "Can I use my own photos and music?",
    a: "Yes. Send us your photographs and choose a song. The Signature and Luxe templates include the love story, gallery and music.",
  },
  {
    q: "How do guests RSVP?",
    a: "Guests reply from the invitation on their phone, with no app or sign-up. Every reply is saved for you, so you always know who is coming and how many seats they need.",
  },
  {
    q: "Do my guests need an app or an account?",
    a: "No. Guests open a link in their browser. There is nothing to download and no account to create.",
  },
  {
    q: "Can I edit my invitation after it is published?",
    a: "Yes. Message us any change to names, details, photographs or messages and we update it for you. Your link stays the same.",
  },
  {
    q: "Can I upgrade my template later?",
    a: "Yes. You can move up to Signature or Luxe by paying the difference. We switch your invitation to the new template and your link stays the same.",
  },
  {
    q: "Do you offer custom domains or bespoke designs?",
    a: "Yes, those are available as additional services. Message us on WhatsApp with what you have in mind and we will put together a quote.",
  },
];

export const CONTACT_WHATSAPP = "https://wa.me/2349035517399";
