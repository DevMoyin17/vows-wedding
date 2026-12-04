/**
 * The couple's names as a heading shows them: the first name, "&" on its own
 * line in the middle, then the second name. Styles come from the template
 * (`ampClassName` keeps each design's ampersand); stacking is in base.css.
 */
export function StackedNames({
  first,
  second,
  ampClassName = "",
  nameClassName = "",
}: {
  first: string;
  second: string;
  ampClassName?: string;
  nameClassName?: string;
}) {
  return (
    <>
      <span className={`names-stack__name ${nameClassName}`.trim()}>{first}</span>
      <span className={`names-stack__amp ${ampClassName}`.trim()}>&amp;</span>
      <span className={`names-stack__name ${nameClassName}`.trim()}>{second}</span>
    </>
  );
}
