import { similar } from "./similar";
self.onmessage = ({ data }: { data: Map<string, number[]> }) =>
  postMessage(similar(data));
