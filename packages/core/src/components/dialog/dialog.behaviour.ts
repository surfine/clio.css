import { controlSound } from "../../runtime/sounds.ts";
import { CANCEL, DEFAULT, TICK, optedOut } from "../../runtime/shared.ts";
import { command } from "../menu/menu.behaviour.ts";

/* ---- Default and cancel buttons from the keyboard ----------------------- */
// Return or Enter is the default button; Esc and Cmd-. are Cancel. The button
// shows pressed for 8 ticks first, as the Dialog Manager flashes it.
const DIALOG = ".modal-dialog, .alert-box, .standard-dialog, .modeless-dialog, .window.movable-modal, dialog, [role=dialog], [role=alertdialog]";

let flashing: Element | null = null;   // the dialog whose button is flashing: a second key does not click it again
const flash = (button: HTMLElement, dialog: Element) => {
  flashing = dialog;
  const had = button.classList.contains("active");
  button.classList.add("active");
  controlSound(button, "p");
  setTimeout(() => { flashing = null; if (!had) button.classList.remove("active"); controlSound(button, "r"); button.click(); }, 8 * TICK);
};

export function install(): void {
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.isComposing || e.keyCode === 229 || e.repeat) return;   // 229: Safari ends a composition before its Enter, with isComposing already false
    const enter = (e.key === "Enter") && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey;
    const cancel = e.key === "Escape" || (e.key === "." && command(e));
    if (!enter && !cancel) return;
    const focus = document.activeElement instanceof Element ? document.activeElement : null;
    const scope = (focus && focus.closest(DIALOG)) || [...document.querySelectorAll("dialog[open]")].pop();
    if (!scope || optedOut(scope)) return;
    if (CSS.supports("selector(:open)") && scope.querySelector(":is(select, input):open")) return;   // the key is the open picker's
    if (enter && focus && (focus.matches("textarea, button, select, [role=button], [contenteditable], a[href], summary") || (focus as HTMLElement).isContentEditable)) return;
    const button = [...scope.querySelectorAll<HTMLElement>(enter ? DEFAULT : CANCEL)].find((b) => b.getClientRects().length && !b.matches("[aria-disabled=true]"));   // not one in a hidden step
    if (!button) return;
    e.preventDefault();
    if (flashing !== scope) flash(button, scope);
  });
}
