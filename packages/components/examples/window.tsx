// components.json's window example and variants, built from the components (test/components.test.ts
// checks the rendered DOM against that markup in both frameworks).
import { Window } from "../src/index.ts";

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' shape-rendering='crispEdges'%3E%3Cpath d='M1 3h6v2h8v9H1z' fill='%23000'/%3E%3Cpath d='M2 4h4v2h8v7H2z' fill='%23fff'/%3E%3C/svg%3E";

export default () => (
  <Window title="Macintosh HD" style={{ width: "300px" }} details={["12 items", "232K in disk", "167K available"]} paneProps={{ style: { height: "96px" } }}>
    <p>A window pane scrolls with the era's scroll bars.</p>
  </Window>
);

export const variants = {
  "Inactive window": () => <Window title="Untitled" inactive style={{ width: "300px" }} paneProps={{ style: { height: "48px" } }} />,
  "With a WindowShade box": () => <Window title="Appearance" shade style={{ width: "300px" }} paneProps={{ style: { height: "48px" } }} />,
  "With an icon in the title": () => <Window title={<><img alt="" src={icon} />Projects</>} style={{ width: "300px" }} paneProps={{ style: { height: "48px" } }} />,
};
