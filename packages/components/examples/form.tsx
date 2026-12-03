import { Form, TextField } from "../src/index.ts";

export default () => (
  <Form style={{ width: "260px" }}>
    <label htmlFor="ns-host">Host:</label>
    <TextField id="ns-host" defaultValue="nextcube.local" />
    <label htmlFor="ns-user">User:</label>
    <TextField id="ns-user" defaultValue="me" />
  </Form>
);
