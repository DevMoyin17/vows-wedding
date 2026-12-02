import { PreviewRoutePage } from "./preview-route";

/** /preview/<invitation id>: the couple's draft, opening first. */
export default function PreviewPage(props: PageProps<"/preview/[id]">) {
  return <PreviewRoutePage params={props.params} />;
}
