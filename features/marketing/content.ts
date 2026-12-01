export const navLinks = [
  { label: "Experience", href: "/#experience" },
  { label: "Templates", href: "/#templates" },
  { label: "How it works", href: "/#how-it-works" },
  { label: "Pricing", href: "/#pricing" },
  { label: "FAQ", href: "/#faq" },
];

export const experience = [
  {
    number: "01",
    title: "The envelope",
    copy: "Your guests receive a link, not a PDF. The first tap opens a lace envelope, breaks a wax seal and reveals the invitation.",
    visual: "envelope",
  },
  {
    number: "02",
    title: "The reveal",
    copy: "Names, families and the first portrait arrive as one cinematic card — designed to feel like your wedding, not a template.",
    visual: "monogram",
  },
  {
    number: "03",
    title: "The countdown",
    copy: "A live countdown keeps the date close, with one-tap calendar downloads for every ceremony.",
    visual: "countdown",
  },
  {
    number: "04",
    title: "The gallery",
    copy: "A moving gallery of your favourite photographs, with music and a lightbox for the moments guests want to linger on.",
    visual: "gallery",
  },
];

export type Template = {
  slug: string;
  name: string;
  style: string;
  status: "live" | "soon";
  palette: [string, string, string];
  floral?: boolean;
};

export const templates: Template[] = [
  {
    slug: "modern-royalty",
    name: "Modern Royalty",
    style: "Cinematic luxury",
    status: "soon",
    palette: ["#171827", "#c6a466", "#f7f1e7"],
  },
  {
    slug: "minimalist-elegance",
    name: "Minimalist Elegance",
    style: "Clean and sophisticated",
    status: "soon",
    palette: ["#fbf7ef", "#241016", "#c6a466"],
  },
  {
    slug: "romantic-garden",
    name: "Romantic Garden",
    style: "Floral and romantic",
    status: "soon",
    palette: ["#f3dedf", "#8f4b5b", "#fbf7ef"],
    floral: true,
  },
  {
    slug: "traditional-luxury",
    name: "Traditional Luxury",
    style: "Rich cultural elegance",
    status: "live",
    palette: ["#3d101f", "#c6a466", "#f7f1e7"],
  },
  {
    slug: "timeless-romance",
    name: "Timeless Romance",
    style: "Classic wedding aesthetic",
    status: "soon",
    palette: ["#3c4a3a", "#e5d7bb", "#f7f1e7"],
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

export const features = [
  {
    title: "Interactive digital invitations",
    copy: "An animated envelope, names, story and photographs in one link.",
  },
  { title: "RSVP management", copy: "Know who is coming, how many seats and what they said." },
  {
    title: "Guest list management",
    copy: "Import, group and manage your guest list from one place.",
  },
  { title: "Wedding countdown", copy: "A live countdown with calendar downloads for every event." },
  {
    title: "Event details and directions",
    copy: "Times, addresses and one-tap directions for every ceremony.",
  },
  { title: "Photo galleries", copy: "A moving gallery of your favourite photographs." },
  {
    title: "Music and animations",
    copy: "Your song and cinematic motion for the moments that matter.",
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
    price: "₦25,000",
    description: "A beautiful invitation with everything your guests need.",
    features: [
      { text: "The Essential template design" },
      { text: "An elegant animated opening" },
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
    price: "₦45,000",
    description: "Your full story, told beautifully.",
    badge: "Most popular",
    features: [
      { text: "Everything in Essential" },
      { text: "The Signature template design" },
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
    price: "₦75,000",
    description: "The complete cinematic experience.",
    features: [
      { text: "Everything in Signature" },
      { text: "The Luxe template design" },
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
