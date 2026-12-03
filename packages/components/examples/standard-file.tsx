import { Button, Listbox, ListboxOption, StandardFile } from "../src/index.ts";

const Side = ({ action, newFolder }: { action: string; newFolder?: boolean }) => (
  <div className="sf-side">
    <span className="sf-disk">Macintosh HD</span>
    <Button disabled>Eject</Button>
    <Button>Desktop</Button>
    {newFolder && <Button className="sf-new-folder">New</Button>}
    <hr className="separator" />
    <Button>Cancel</Button>
    <Button default>{action}</Button>
  </div>
);

export default () => (
  <StandardFile label="Open">
    <div className="sf-browse">
      <select aria-label="Folder"><option>Macintosh HD</option></select>
      <Listbox className="clio-scroll" aria-label="Files">
        <ListboxOption className="sf-folder" selected>Documents</ListboxOption>
        <ListboxOption className="sf-folder">System Folder</ListboxOption>
        <ListboxOption className="sf-document">Read Me</ListboxOption>
        <ListboxOption className="sf-document">Shopping List</ListboxOption>
      </Listbox>
    </div>
    <Side action="Open" />
  </StandardFile>
);

export const variants = {
  Save: () => (
    <StandardFile label="Save">
      <div className="sf-browse">
        <select aria-label="Folder"><option>Documents</option></select>
        <Listbox className="clio-scroll" aria-label="Files">
          <ListboxOption className="sf-folder">Letters</ListboxOption>
          <ListboxOption className="sf-document" aria-disabled="true">Read Me</ListboxOption>
          <ListboxOption className="sf-document" aria-disabled="true">Shopping List</ListboxOption>
        </Listbox>
        <label htmlFor="clio-sf-name">Save this document as:</label>
        <input type="text" id="clio-sf-name" defaultValue="untitled" />
        <label className="sf-option"><input type="checkbox" /> Save As Stationery</label>
      </div>
      <Side action="Save" newFolder />
    </StandardFile>
  ),
};
