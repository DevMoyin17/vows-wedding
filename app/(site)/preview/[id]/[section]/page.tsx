import { PreviewRoutePage } from "../preview-route";

/** /preview/<invitation id>/<section>: the couple's draft at one section. */
export default function PreviewSectionPage(props: PageProps<"/preview/[id]/[section]">) {
  return <PreviewRoutePage params={props.params} />;
}
