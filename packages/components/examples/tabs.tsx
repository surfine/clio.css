import { FieldRow, Select, Tab, TabList, TabPanel } from "../src/index.ts";

export default () => (
  <div style={{ width: "320px" }}>
    <TabList aria-label="Appearance">
      <Tab selected>Appearance</Tab>
      <Tab>Fonts</Tab>
      <Tab>Sound</Tab>
    </TabList>
    <TabPanel>
      <FieldRow>
        <Select id="clio-theme" label="Theme:">
          <option>Mac OS Default</option>
        </Select>
      </FieldRow>
    </TabPanel>
  </div>
);

export const variants = {
  "Panes switched by clio.js": () => (
    <div style={{ width: "320px" }}>
      <TabList aria-label="Sound" data-clio-tabs="">
        <Tab id="clio-tab-alerts" selected aria-controls="clio-pane-alerts">Alerts</Tab>
        <Tab id="clio-tab-volumes" aria-controls="clio-pane-volumes">Volumes</Tab>
      </TabList>
      <TabPanel id="clio-pane-alerts" aria-labelledby="clio-tab-alerts">
        <p style={{ margin: "0" }}>Choose an alert sound.</p>
      </TabPanel>
      <TabPanel id="clio-pane-volumes" aria-labelledby="clio-tab-volumes" hidden>
        <p style={{ margin: "0" }}>Set the volume of each output.</p>
      </TabPanel>
    </div>
  ),
};
