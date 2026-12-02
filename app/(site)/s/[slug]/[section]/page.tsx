import { InvitationRoutePage, invitationMetadata } from "../../../i/[slug]/invitation-route";

/** <slug>.<root>/<section>: the invitation at that section, on the couple's own address. */
export const generateMetadata = invitationMetadata;

export default function SubdomainSectionPage(props: PageProps<"/s/[slug]/[section]">) {
  return <InvitationRoutePage {...props} base="" />;
}
