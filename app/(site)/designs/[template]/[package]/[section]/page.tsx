import { DesignRoutePage } from "../design-route";

/** /designs/<template>/<package>/<section>: a design's preview at one section. */
export default function DesignPreviewSectionPage(
  props: PageProps<"/designs/[template]/[package]/[section]">,
) {
  return <DesignRoutePage params={props.params} />;
}
