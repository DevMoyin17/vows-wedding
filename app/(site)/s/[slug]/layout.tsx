import "@/features/guest/styles";

/**
 * /s/<slug>: internal only. proxy.ts rewrites <slug>.<ROOT_DOMAIN>/… here so
 * the invitation is drawn with section URLs at the root ("/rsvp"); visiting
 * /s/… directly answers 404.
 */
export default function SubdomainInvitationLayout({ children }: { children: React.ReactNode }) {
  return children;
}
