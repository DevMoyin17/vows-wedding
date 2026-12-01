import { InvitationRoutePage, invitationMetadata } from "../invitation-route";

/** /i/<slug>/<section>: the invitation page, scrolled to that section. */
export const generateMetadata = invitationMetadata;

export default function SectionPage(props: PageProps<"/i/[slug]/[section]">) {
  return <InvitationRoutePage {...props} />;
}
