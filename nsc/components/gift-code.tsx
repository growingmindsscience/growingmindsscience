import { Fragment } from "react";

/**
 * A gift code that may go onto a new line after a hyphen and nowhere else, so
 * large text on a small phone never cuts a group of four in two. (Left alone,
 * a browser won't break between a hyphen and a digit.) It still copies and
 * reads as one code.
 */
export function GiftCode({ code }: { code: string }) {
  const groups = code.split("-");
  return groups.map((group, index) => (
    <Fragment key={index}>
      {index > 0 && <wbr />}
      <span className="whitespace-nowrap">{index < groups.length - 1 ? `${group}-` : group}</span>
    </Fragment>
  ));
}
