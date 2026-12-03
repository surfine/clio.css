import { Miniwindow } from "../src/index.ts";

export default () => (
  <Miniwindow title="Mail.app" aria-label="Mail.app minimized">
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <rect x="6" y="10" width="28" height="20" fill="#fff" stroke="#000" />
      <path d="M6 10l14 11L34 10" fill="none" stroke="#000" />
    </svg>
  </Miniwindow>
);
