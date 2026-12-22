import type { Style } from "clio-jsx";

type Name = string | false | null | undefined;

/** Class names from strings and flags: cx("window", inactive && "inactive"). */
export const cx = (...names: Name[]): string => names.filter(Boolean).join(" ");

/** The caller's props with the component's own class names first. Preact takes `class` as well as `className`. */
export const classed = <P extends { class?: string | undefined; className?: string | undefined }>({ class: cls, className, ...rest }: P = {} as P, ...own: Name[]) =>
  ({ ...rest, className: cx(...own, cls, className) || undefined });

/** `style` (an object, or in Preact a string) with one custom property added. */
export const withVar = (style: Style | undefined, name: string, value: string): Style =>
  (typeof style === "string" ? `${style};${name}:${value}` : { ...style, [name]: value }) as Style;

/** A collapse box's props. With `collapsed` given the component owns the state: preventDefault keeps clio.js from folding the window as well. */
export const foldBox = (collapsed: boolean | undefined, onFold: (() => void) | undefined) =>
  collapsed === undefined
    ? { onClick: onFold }
    : { "aria-expanded": !collapsed, onClick: (e: { preventDefault(): void }) => { e.preventDefault(); onFold?.(); } };
