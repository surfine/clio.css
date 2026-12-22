// Check box: a native <input type=checkbox> inside its <label>; every other prop goes to the input.
import { type Attrs, type Node, useLayoutEffect, useRef } from "clio-jsx";
import { plain } from "./cx.ts";

/** Preact's input has the prop (and takes a signal), React's does not. */
type Mixed<P> = "indeterminate" extends keyof P ? P["indeterminate" & keyof P] : boolean | undefined;

export type CheckboxProps = Omit<Attrs<"input">, "type" | "role" | "indeterminate"> & {
  label: Node;
  /** The mixed state (some of a group on). HTML has no attribute for it. */
  indeterminate?: Mixed<Attrs<"input">>;
};

export function Checkbox({ label, indeterminate, ...input }: CheckboxProps) {
  const mixed = plain(indeterminate) as boolean | undefined;
  const row = useRef<HTMLLabelElement>(null);
  const was = useRef(false);
  // After every render: a click clears the browser's own flag. The ref is on the label, so the caller's ref goes to the input.
  useLayoutEffect(() => {
    if (mixed !== undefined || was.current) row.current!.querySelector("input")!.indeterminate = !!mixed;
    was.current = mixed !== undefined;   // left out again: cleared once, then the page's own
  });
  return (
    <label ref={row}>
      <input {...input} type="checkbox" /> {label}
    </label>
  );
}
