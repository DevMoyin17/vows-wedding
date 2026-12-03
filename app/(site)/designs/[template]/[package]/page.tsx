import { DesignRoutePage } from "./design-route";

/** /designs/<template>/<package>: a design's preview, opening first. */
export default function DesignPreviewPage(props: PageProps<"/designs/[template]/[package]">) {
  return <DesignRoutePage params={props.params} />;
}
