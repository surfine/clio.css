import { Shelf } from "../src/index.ts";

export default () => (
  <Shelf aria-label="Shelf" style={{ width: "280px" }}>
    <figure className="icon">
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="4" y="4" width="24" height="24" fill="#fff" stroke="#000" />
      </svg>
      <figcaption>Home</figcaption>
    </figure>
    <figure className="icon">
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="4" y="6" width="24" height="20" fill="#aaa" stroke="#000" />
      </svg>
      <figcaption>LocalApps</figcaption>
    </figure>
  </Shelf>
);
