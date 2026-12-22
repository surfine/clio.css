// Window-like and shell chrome: control strip, desktop and icons, dock, rounded and side-title
// windows, split view.
import type { Attrs, Node } from "clio-jsx";
import { classed, foldBox } from "./cx.ts";

export type ControlStripProps = Attrs<"div"> & {
  /** Folded to its handle. */
  collapsed?: boolean;
  scrollBackDisabled?: boolean;
  scrollForwardDisabled?: boolean;
  onScrollBack?: () => void;
  onScrollForward?: () => void;
  /** The handle's click (fold or unfold). */
  onToggle?: () => void;
  /** Accessible name of the module toolbar. */
  label?: string;
};

/** Control Strip; children are ControlStripModules. */
export function ControlStrip({ collapsed, scrollBackDisabled, scrollForwardDisabled, onScrollBack, onScrollForward, onToggle, label = "Control Strip", children, ...rest }: ControlStripProps) {
  return (
    <div {...classed(rest, "control-strip", collapsed && "is-collapsed")}>
      {!collapsed && <button type="button" className="control-strip-scroll control-strip-scroll-back" disabled={!!scrollBackDisabled} aria-label="Scroll back" onClick={onScrollBack} />}
      {!collapsed && (
        <div className="control-strip-modules" role="toolbar" aria-label={label}>
          <div className="control-strip-module-track">{children}</div>
        </div>
      )}
      {!collapsed && <button type="button" className="control-strip-scroll control-strip-scroll-forward" disabled={!!scrollForwardDisabled} aria-label="Scroll forward" onClick={onScrollForward} />}
      <button type="button" className="control-strip-handle" aria-label={collapsed ? "Expand Control Strip" : "Collapse Control Strip"} onClick={onToggle} />
    </div>
  );
}

export type ControlStripModuleProps = Attrs<"button"> & { open?: boolean };

/** One module button; children are its icon (an <svg>). Name it with aria-label. */
export function ControlStripModule({ open, ...rest }: ControlStripModuleProps) {
  return <button type="button" aria-haspopup="menu" aria-expanded={!!open} {...classed(rest, "control-strip-module")} />;
}

export function Desktop(props: Attrs<"div">) {
  return <div {...classed(props, "desktop")} />;
}

export type DesktopIconProps = Omit<Attrs<"button">, "children"> & {
  label: Node;
  selected?: boolean;
  /** The icon artwork (an <svg>). */
  children?: Node;
};

export function DesktopIcon({ label, selected, children, ...rest }: DesktopIconProps) {
  return (
    <button type="button" {...classed(rest, "icon", selected && "selected")} aria-pressed={!!selected}>
      {children}
      <span>{label}</span>
    </button>
  );
}

/** NeXTSTEP workspace dock. */
export function Dock(props: Attrs<"ul">) {
  return <ul {...classed(props, "dock")} />;
}

export type DockItemProps = Omit<Attrs<"li">, "children"> & {
  /** The app's name; the button reads "<name> (running)" or "(not running)". */
  name: string;
  /** Default true. */
  running?: boolean;
  buttonProps?: Attrs<"button">;
  /** The icon artwork (an <svg>). */
  children?: Node;
};

export function DockItem({ name, running = true, buttonProps, children, ...rest }: DockItemProps) {
  return (
    <li {...classed(rest, !running && "not-running")}>
      <button type="button" aria-label={`${name} (${running ? "running" : "not running"})`} {...classed(buttonProps, "icon")}>{children}</button>
    </li>
  );
}

export type RoundedWindowProps = Omit<Attrs<"div">, "title"> & {
  title: Node;
  /** Draw the close box (default true). */
  closable?: boolean;
  onClose?: () => void;
};

export function RoundedWindow({ title, closable = true, onClose, children, ...rest }: RoundedWindowProps) {
  return (
    <div {...classed(rest, "rounded-window")}>
      <div className="rounded-title">
        {closable && <button type="button" className="close" aria-label="Close" onClick={onClose} />}
        <h3>{title}</h3>
      </div>
      {children}
    </div>
  );
}

export type UtilityWindowProps = Omit<Attrs<"div">, "title"> & {
  title: Node;
  /** Title runs down the side. */
  side?: boolean;
  /** Draw the close box (default true). */
  closable?: boolean;
  /** Draw the collapse box (default true). */
  collapsible?: boolean;
  /** Folded to the title bar. Given, this prop owns the state (change it in onCollapse) and clio.js leaves the box alone. */
  collapsed?: boolean;
  onClose?: () => void;
  onCollapse?: () => void;
  paneProps?: Attrs<"div">;
};

/** Utility (palette) window: close and collapse boxes, optional side title. */
export function UtilityWindow({ title, side, closable = true, collapsible = true, collapsed, onClose, onCollapse, paneProps, children, ...rest }: UtilityWindowProps) {
  return (
    <div {...classed(rest, "window", "utility", side && "side", collapsed && "collapsed")}>
      <div className="title-bar">
        {closable && <button type="button" className="close" aria-label="Close" onClick={onClose} />}
        <h3 className="title">{title}</h3>
        {collapsible && <button type="button" className="collapse" aria-label="Collapse" {...foldBox(collapsed, onCollapse)} />}
      </div>
      <div {...classed(paneProps, "window-pane")}>{children}</div>
    </div>
  );
}

export function SplitView(props: Attrs<"div">) {
  return <div {...classed(props, "split-view")} />;
}

/** The draggable split box at the scroll bar's end. */
export function SplitBar(props: Omit<Attrs<"div">, "role">) {
  // biome-ignore lint/a11y/useSemanticElements: the ARIA role is part of clio.css's markup contract (clio.js and the stylesheet select on it)
  return <div aria-label="Split" {...classed(props, "split-bar")} role="separator" />;
}

/** The line between the panes. */
export function SplitLine(props: Omit<Attrs<"div">, "role">) {
  // biome-ignore lint/a11y/useSemanticElements: the ARIA role is part of clio.css's markup contract (clio.js and the stylesheet select on it)
  return <div {...classed(props, "split-line")} role="separator" />;
}

export type TabsProps = Attrs<"div">;

/** Tab row: children are Tabs. Name it with aria-label. */
export function TabList(props: Omit<TabsProps, "role">) {
  return <div {...props} role="tablist" />;
}

export type TabProps = Omit<Attrs<"button">, "role"> & { selected?: boolean };

export function Tab({ selected, ...rest }: TabProps) {
  return <button type="button" {...rest} role="tab" aria-selected={!!selected} />;
}

export function TabPanel(props: Omit<TabsProps, "role">) {
  return <div {...props} role="tabpanel" />;
}
