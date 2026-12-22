// Small single-element controls and chrome: bevel button, help button, little arrows, chasing
// arrows, image well, balloon, placard, pull-down, disclosure triangle, type scale and scope.
import type { Attrs, Style } from "clio-jsx";
import { classed, withVar } from "./cx.ts";

export type BevelButtonProps = Attrs<"button"> & {
  /** A pop-up bevel button (draws the menu arrow). */
  menu?: boolean;
  /** A toggle: present sets aria-pressed. */
  pressed?: boolean;
};

export function BevelButton({ menu, pressed, ...rest }: BevelButtonProps) {
  return <button type="button" aria-haspopup={menu ? "menu" : undefined} {...classed(rest, "bevel", menu && "menu")} aria-pressed={pressed} />;
}

export function HelpButton(props: Attrs<"button">) {
  return <button type="button" aria-label="Help" {...classed(props, "help-button")} />;
}

export type LittleArrowsProps = Omit<Attrs<"span">, "role"> & {
  onIncrease?: () => void;
  onDecrease?: () => void;
  increaseLabel?: string;
  decreaseLabel?: string;
};

/** The paired up/down arrows beside a number field. */
export function LittleArrows({ onIncrease, onDecrease, increaseLabel = "Increase", decreaseLabel = "Decrease", ...rest }: LittleArrowsProps) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: the ARIA role is part of clio.css's markup contract (clio.js and the stylesheet select on it)
    <span {...classed(rest, "little-arrows")} role="group">
      <button type="button" className="up" aria-label={increaseLabel} onClick={onIncrease} />
      <button type="button" className="down" aria-label={decreaseLabel} onClick={onDecrease} />
    </span>
  );
}

/** The busy indicator; label it with aria-label. */
export function ChasingArrows(props: Omit<Attrs<"span">, "role">) {
  return <span {...classed(props, "chasing-arrows")} role="status" />;
}

export function ImageWell(props: Attrs<"div">) {
  return <div {...classed(props, "image-well")} />;
}

/** Help balloon (Balloon Help). */
export function Balloon(props: Omit<Attrs<"div">, "role">) {
  return <div {...classed(props, "balloon")} role="tooltip" />;
}

/** A status placard at a window's edge ("Page 1"). */
export function Placard(props: Omit<Attrs<"span">, "role">) {
  return <span {...classed(props, "placard")} role="status" />;
}

export type PullDownProps = Attrs<"button"> & { open?: boolean };

/** NeXTSTEP pull-down list button. */
export function PullDown({ open, ...rest }: PullDownProps) {
  return <button type="button" aria-haspopup="menu" aria-expanded={!!open} {...classed(rest, "pull-down")} />;
}

export type DisclosureProps = Attrs<"button"> & { expanded?: boolean };

/** The disclosure triangle button (for the native <details>, clio.css styles <summary> itself). */
export function Disclosure({ expanded, ...rest }: DisclosureProps) {
  return <button type="button" {...classed(rest, "disclosure")} aria-expanded={!!expanded} />;
}

/** Scope element: the era's tokens and font apply inside it. */
export function ClioScope(props: Attrs<"div">) {
  return <div {...classed(props, "clio")} />;
}

/** A scrolling region drawn with the era's scroll bars. */
export function ScrollArea(props: Attrs<"div">) {
  return <div {...classed(props, "clio", "clio-scroll")} />;
}

export type MiniwindowProps = Attrs<"div"> & { title: string };

/** NeXTSTEP 64x64 minimized window tile. */
export function Miniwindow({ title, children, ...rest }: MiniwindowProps) {
  return (
    <div {...classed(rest, "miniwindow")}>
      <div className="miniwindow-title">{title}</div>
      {children}
    </div>
  );
}

export type ColorWellProps = Omit<Attrs<"button">, "style"> & { color?: string; pressed?: boolean; style?: Style | undefined };

/** NeXTSTEP NSColorWell swatch button. */
export function ColorWell({ color = "#aaaaaa", pressed, style, ...rest }: ColorWellProps) {
  return <button type="button" {...classed(rest, "color-well")} aria-pressed={pressed} style={withVar(style, "--clio-color", color)} />;
}

/** NeXTSTEP NSForm aligned label/field matrix. */
export function Form(props: Attrs<"div">) {
  return <div {...classed(props, "form")} />;
}

/** NeXTSTEP File Viewer top shelf. */
export function Shelf(props: Attrs<"div">) {
  return <div {...classed(props, "shelf")} />;
}

export type ComboBoxProps = Omit<Attrs<"input">, "type" | "style"> & {
  /** Names the field when no <label> does (or give `id` and a label of your own). */
  inputLabel?: string;
  buttonLabel?: string;
  onButtonClick?: () => void;
  style?: Style | undefined;
};

/** Mac OS 8/9 Appearance Manager combo box. className and style go to the box, every other prop to the <input>. */
export function ComboBox({ inputLabel, buttonLabel = "Show choices", onButtonClick, class: cls, className, style, ...input }: ComboBoxProps) {
  return (
    <div {...classed({ class: cls, className }, "combo-box")} style={style}>
      <input type="text" aria-label={inputLabel} {...(input as Attrs<"input">)} />
      <button type="button" aria-label={buttonLabel} disabled={input.disabled} onClick={onButtonClick} />
    </div>
  );
}

export type TextProps = Attrs<"p"> & {
  variant: "heading" | "text" | "display";
  as?: "p" | "h1" | "h2" | "h3" | "h4" | "span" | "div";
};

/** Type scale: heading (system font), text (application font) or display (any other size). */
export function Text({ variant, as = "p", ...rest }: TextProps) {
  const Tag = as as "p";
  return <Tag {...classed(rest, variant)} />;
}
