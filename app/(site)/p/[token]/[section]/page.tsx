import { SharedRoutePage } from "../shared-route";

/** /p/<token>/<section>: a shared draft at one section. */
export default function SharedPreviewSectionPage(props: PageProps<"/p/[token]/[section]">) {
  return <SharedRoutePage params={props.params} />;
}
