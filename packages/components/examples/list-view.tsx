import { Disclosure, ListView, ListViewCell, ListViewHeader, ListViewRow, SortDirectionHeader } from "../src/index.ts";

export default () => (
  <ListView style={{ width: "340px" }}>
    <thead>
      <tr>
        <ListViewHeader sort="ascending">Name</ListViewHeader>
        <ListViewHeader>Date Modified</ListViewHeader>
        <SortDirectionHeader />
      </tr>
    </thead>
    <tbody>
      <tr>
        <ListViewCell sorted><Disclosure aria-label="Show" /> <span className="name">Developer</span></ListViewCell>
        <ListViewCell colSpan={2}>Thu, Apr 14, 2022</ListViewCell>
      </tr>
      <tr>
        <ListViewCell sorted><Disclosure aria-label="Show" /> <span className="name">Games</span></ListViewCell>
        <ListViewCell colSpan={2}>Thu, Apr 14, 2022</ListViewCell>
      </tr>
    </tbody>
  </ListView>
);

export const variants = {
  "Outline with a selected row": () => (
    <ListView role="treegrid" aria-label="Infinite HD" style={{ width: "340px" }}>
      <thead>
        <tr>
          <ListViewHeader sort="ascending">Name</ListViewHeader>
          <ListViewHeader>Date Modified</ListViewHeader>
          <SortDirectionHeader />
        </tr>
      </thead>
      <tbody>
        <ListViewRow aria-level={1} aria-expanded="true">
          <ListViewCell sorted><Disclosure expanded aria-label="Hide" /> <span className="name">Developer</span></ListViewCell>
          <ListViewCell colSpan={2}>Thu, Apr 14, 2022</ListViewCell>
        </ListViewRow>
        <ListViewRow level={1} selected aria-level={2}>
          <ListViewCell sorted><Disclosure aria-label="Show" /> <span className="name">Tools</span></ListViewCell>
          <ListViewCell colSpan={2}>Thu, Apr 14, 2022</ListViewCell>
        </ListViewRow>
        <ListViewRow aria-level={1}>
          <ListViewCell sorted><Disclosure aria-label="Show" /> <span className="name">Games</span></ListViewCell>
          <ListViewCell colSpan={2}>Thu, Apr 14, 2022</ListViewCell>
        </ListViewRow>
      </tbody>
    </ListView>
  ),
};
