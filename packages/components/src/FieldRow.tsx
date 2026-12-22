// Layout rows the control examples sit in: .field-row (inline) and .field-row-stacked.
import type { Attrs } from "clio-jsx";
import { classed } from "./cx.ts";

export type FieldRowProps = Attrs<"div"> & { stacked?: boolean };

export function FieldRow({ stacked, ...rest }: FieldRowProps) {
  return <div {...classed(rest, stacked ? "field-row-stacked" : "field-row")} />;
}
