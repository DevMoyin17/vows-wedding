import { InvitationRoutePage, invitationMetadata } from "../../i/[slug]/invitation-route";

/** <slug>.<root>/: the opening, on the couple's own address. */
export const generateMetadata = invitationMetadata;

export default function SubdomainEnvelopePage(props: PageProps<"/s/[slug]">) {
  return <InvitationRoutePage {...props} base="" />;
}
