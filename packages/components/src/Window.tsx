// Document window: frame, title bar (close, title, zoom, optional WindowShade box), an optional
// details bar and the scrolling pane. Boxes are buttons with the labels clio.js and screen
// readers use; onClose/onZoom/onShade are their clicks. The title is a heading (h3 unless titleAs).
import type { Attrs, Node } from "clio-jsx";
import { classed, foldBox } from "./cx.ts";

export type WindowProps = Omit<Attrs<"div">, "title"> & {
  title: Node;
  titleAs?: "h1" | "h2" | "h3" | "h4";
  inactive?: boolean;
  /** Draw the close box (default true). */
  closable?: boolean;
  /** Draw the zoom box (default true). NeXTSTEP has no zoom box: there it means the resize bar. */
  zoomable?: boolean;
  /** Draw the WindowShade (collapse) box. */
  shade?: boolean;
  /** Folded to the title bar. Given, this prop owns the state (change it in onShade) and clio.js leaves the box alone. */
  collapsed?: boolean;
  /** The details bar's cells (item count, disk use). */
  details?: Node[];
  paneProps?: Attrs<"div">;
  onClose?: () => void;
  onZoom?: () => void;
  onShade?: () => void;
};

export function Window({ title, titleAs: Title = "h3", inactive, closable = true, zoomable = true, shade, collapsed, details, paneProps, onClose, onZoom, onShade, children, ...rest }: WindowProps) {
  return (
    <div {...classed(rest, "window", inactive && "inactive", collapsed && "collapsed")}>
      <div className="title-bar">
        {closable && <button type="button" className="close" aria-label="Close" onClick={onClose} />}
        <Title className="title">{title}</Title>
        {zoomable && <button type="button" className="resize" aria-label="Zoom" onClick={onZoom} />}
        {shade && <button type="button" className="shade" aria-label="Collapse" {...foldBox(collapsed, onShade)} />}
      </div>
      {details && (
        <div className="details-bar">
          {details.map((d, i) => <span key={i}>{d}</span>)}
        </div>
      )}
      <div {...classed(paneProps, "window-pane")}>{children}</div>
    </div>
  );
}
