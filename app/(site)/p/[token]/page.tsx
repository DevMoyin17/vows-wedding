import { SharedRoutePage } from "./shared-route";

/** /p/<token>: a couple's draft shared by private link, opening first. */
export default function SharedPreviewPage(props: PageProps<"/p/[token]">) {
  return <SharedRoutePage params={props.params} />;
}
