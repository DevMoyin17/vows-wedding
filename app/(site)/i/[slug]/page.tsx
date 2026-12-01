import { InvitationRoutePage, invitationMetadata } from "./invitation-route";

/** /i/<slug>: the opening envelope. */
export const generateMetadata = invitationMetadata;

export default function EnvelopePage(props: PageProps<"/i/[slug]">) {
  return <InvitationRoutePage {...props} />;
}
