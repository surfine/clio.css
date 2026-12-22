import { BevelButton, Button, Disclosure, HelpButton, ListView, ListViewCell, ListViewHeader, NavDialog, SortDirectionHeader } from "../src/index.ts";

const Location = ({ where }: { where: string }) => (
  <div className="nav-location">
    <select aria-label="Location"><option>{where}</option></select>
    <div className="nav-shortcuts">
      <BevelButton menu aria-label="Shortcuts">☞</BevelButton>
      <BevelButton menu aria-label="Favorites">★</BevelButton>
      <BevelButton menu aria-label="Recent" disabled>◷</BevelButton>
    </div>
  </div>
);

const Row = ({ name }: { name: string }) => (
  <tr>
    <ListViewCell sorted><Disclosure aria-label="Show" /> <span className="name">{name}</span></ListViewCell>
    <ListViewCell colSpan={2}>3/16/23</ListViewCell>
  </tr>
);

const Files = () => (
  <div className="nav-files clio-scroll">
    <ListView>
      <thead>
        <tr>
          <ListViewHeader sort="ascending">Name</ListViewHeader>
          <ListViewHeader>Date Modified</ListViewHeader>
          <SortDirectionHeader />
        </tr>
      </thead>
      <tbody>
        <Row name="Documents" />
        <Row name="Pictures" />
        <Row name="Projects" />
      </tbody>
    </ListView>
  </div>
);

export default () => (
  <NavDialog title="Open" titleId="clio-nav-open" style={{ width: "429px", height: "287px" }}>
    <Location where="Desktop Pictures" />
    <Files />
    <div className="nav-options"><Button>Show Preview</Button></div>
    <hr className="separator" />
    <div className="dialog-buttons">
      <HelpButton />
      <Button>Cancel</Button>
      <Button default>Open</Button>
    </div>
  </NavDialog>
);

export const variants = {
  Save: () => (
    <NavDialog title="Save" titleId="clio-nav-save" style={{ width: "429px", height: "300px" }}>
      <Location where="Documents" />
      <Files />
      <div className="nav-name"><label htmlFor="clio-nav-name">Name:</label><input id="clio-nav-name" type="text" defaultValue="untitled" /></div>
      <hr className="separator" />
      <div className="dialog-buttons">
        <HelpButton />
        <Button>Cancel</Button>
        <Button default>Save</Button>
      </div>
    </NavDialog>
  ),
};
