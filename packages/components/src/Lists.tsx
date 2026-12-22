// Lists: list box (and the NeXTSTEP browser of list boxes), the Finder list view's table parts.
import type { Attrs } from "clio-jsx";
import { classed } from "./cx.ts";

export type ListboxProps = Omit<Attrs<"ul">, "role">;

export function Listbox(props: ListboxProps) {
  // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the ARIA role is part of clio.css's markup contract (clio.js and the stylesheet select on it)
  return <ul {...classed(props, "listbox")} role="listbox" />;
}

export type ListboxOptionProps = Omit<Attrs<"li">, "role"> & {
  selected?: boolean;
  /** NeXTSTEP browser: the row opens a column to its right. */
  branch?: boolean;
};

export function ListboxOption({ selected, branch, ...rest }: ListboxOptionProps) {
  // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the ARIA role is part of clio.css's markup contract (clio.js and the stylesheet select on it)
  // biome-ignore lint/a11y/useFocusableInteractive: the ARIA role is part of clio.css's markup contract (clio.js and the stylesheet select on it)
  return <li {...classed(rest, branch && "branch")} role="option" aria-selected={selected || undefined} />;
}

/** NeXTSTEP browser: columns of list boxes side by side. */
export function Browser(props: Attrs<"div">) {
  return <div {...classed(props, "browser")} />;
}

export function ListView(props: Attrs<"table">) {
  return <table {...classed(props, "list-view")} />;
}

export type ListViewHeaderProps = Attrs<"th"> & { sort?: "ascending" | "descending" };

/** A column header; `sort` marks the sorted column. */
export function ListViewHeader({ sort, ...rest }: ListViewHeaderProps) {
  return <th {...rest} aria-sort={sort} />;
}

/** The header cell that carries the sort-direction arrow. */
export function SortDirectionHeader(props: Attrs<"th">) {
  return <th aria-label="Sort direction" {...classed(props, "sort-direction")} />;
}

export function ListViewCell({ sorted, ...rest }: Attrs<"td"> & { sorted?: boolean }) {
  return <td {...classed(rest, sorted && "sorted")} />;
}

export type ListViewRowProps = Attrs<"tr"> & {
  /** Lit, by its `<span className="name">`; give the table role="grid" when rows can be selected. */
  selected?: boolean;
  /** An outline's depth: 0 for the top level. */
  level?: number;
};

export function ListViewRow({ selected, level, style, ...rest }: ListViewRowProps) {
  const s = level ? { ...(typeof style === "object" && style ? style : {}), "--clio-level": String(level) } as ListViewRowProps["style"] : style;
  return <tr {...rest} aria-selected={selected || undefined} style={s} />;
}
