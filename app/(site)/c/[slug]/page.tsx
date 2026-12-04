import { InvitationRoutePage, invitationMetadata } from "../../i/[slug]/invitation-route";

/** /<slug>: the opening, on the main site. */
export const generateMetadata = invitationMetadata;

export default function PathEnvelopePage(props: PageProps<"/c/[slug]">) {
  return <InvitationRoutePage {...props} base="slug" />;
}
