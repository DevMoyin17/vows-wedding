import "@/features/guest/styles";

/**
 * /c/<slug>: internal only. proxy.ts rewrites the main site's /<slug>/… here
 * so the invitation is drawn with its section URLs under /<slug>; visiting
 * /c/… directly answers 404.
 */
export default function PathInvitationLayout({ children }: { children: React.ReactNode }) {
  return children;
}
