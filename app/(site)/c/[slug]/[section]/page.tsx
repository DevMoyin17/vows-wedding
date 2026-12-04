import { InvitationRoutePage, invitationMetadata } from "../../../i/[slug]/invitation-route";

/** /<slug>/<section>: the invitation at that section, on the main site. */
export const generateMetadata = invitationMetadata;

export default function PathSectionPage(props: PageProps<"/c/[slug]/[section]">) {
  return <InvitationRoutePage {...props} base="slug" />;
}
