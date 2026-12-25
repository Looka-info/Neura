import { execute } from "./contract";
self.onmessage = ({ data }) => {
  try {
    self.postMessage(execute(data));
  } catch {
    self.postMessage(null);
  }
};
