// Alert box (icon, message, button row) and the plain standard dialog box.
import type { Attrs, Node } from "clio-jsx";
import { classed, cx } from "./cx.ts";

export type AlertBoxProps = Omit<Attrs<"div">, "role"> & {
  icon?: "caution" | "note" | "stop";
  /** The message; labels the dialog (aria-labelledby points at it). */
  message: Node;
  messageId: string;
  /** The buttons, drawn in the dialog-buttons row (mark the default one with <Button default>). */
  children?: Node;
};

export function AlertBox({ icon, message, messageId, children, ...rest }: AlertBoxProps) {
  return (
    <div aria-labelledby={messageId} {...classed(rest, "alert-box")} role="alertdialog">
      {icon && <span className={cx("alert-icon", icon)} aria-hidden="true" />}
      <p id={messageId}>{message}</p>
      <div className="dialog-buttons">{children}</div>
    </div>
  );
}

export function StandardDialog(props: Attrs<"div">) {
  return <div {...classed(props, "standard-dialog")} />;
}

export type NavDialogProps = Omit<Attrs<"div">, "role" | "title"> & {
  /** The window's title ("Open", "Save", "Choose a File"). */
  title: Node;
  titleId: string;
};

/** Navigation Services' Open or Save dialog: a movable modal window laid out for its
 * location row, file list and buttons, which go in as children. */
export function NavDialog({ title, titleId, children, ...rest }: NavDialogProps) {
  return (
    <div {...classed(rest, "window", "movable-modal", "nav-dialog")} role="dialog" aria-labelledby={titleId}>
      <div className="title-bar">
        <h2 className="title" id={titleId}>{title}</h2>
      </div>
      <div className="window-pane">{children}</div>
    </div>
  );
}

export type StandardFileProps = Omit<Attrs<"div">, "role"> & {
  /** Standard File's dialogs have no title: name the dialog ("Open", "Save"). */
  label: string;
};

/** Standard File's Open or Save dialog (System 6 and 7): a .sf-browse column (pop-up, file
 * list, Save's prompt and field) and a .sf-side column (disk, buttons), as children. */
export function StandardFile({ label, ...rest }: StandardFileProps) {
  return <div {...classed(rest, "modal-dialog", "standard-file")} role="dialog" aria-label={label} />;
}
