// Push button: the native <button>. `default` draws the default ring (Return clicks it under
// clio.js), `pressed` the held look for a specimen; disabled is the native attribute.
import type { Attrs } from "clio-jsx";
import { classed } from "./cx.ts";

export type ButtonProps = Attrs<"button"> & { default?: boolean; pressed?: boolean };

export function Button({ default: isDefault, pressed, ...rest }: ButtonProps) {
  return <button {...classed(rest, isDefault && "default", pressed && "active")} />;
}
