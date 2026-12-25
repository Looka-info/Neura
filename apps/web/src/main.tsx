import { Component, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/jetbrains-mono/index.css";
import "./style.css";
import { useStore, flush, mount } from "../../../packages/core/store";
import { storage } from "../../../packages/storage";
import { Welcome } from "./Welcome";
import { Workspace } from "./Workspace";
import { download } from "../../../packages/ui";
class Boundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <section className="page">
        <h2>Workspace interrupted</h2>
        <button
          onClick={() =>
            download("recovery.json", JSON.stringify(useStore.getState().v))
          }
        >
          Export recovery copy
        </button>
        <button
          onClick={() => {
            localStorage.removeItem("neura-active");
            location.reload();
          }}
        >
          Return to vaults
        </button>
      </section>
    ) : (
      this.props.children
    );
  }
}
function App() {
  const v = useStore((s) => s.v);
  return v ? <Workspace key={v.id} v={v} /> : <Welcome />;
}
window.addEventListener("beforeunload", (e) => {
  if (useStore.getState().status !== "Saved") {
    void flush();
    e.preventDefault();
    e.returnValue = true;
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) void flush();
});
async function start() {
  try {
    const key = localStorage.getItem("neura-active");
    if (
      key &&
      !["demo", "create"].includes(
        new URLSearchParams(location.search).get("start") ?? "",
      )
    )
      mount(await storage.read(key));
  } catch (e) {
    alert("Could not reopen your vault. " + String(e));
  }
  createRoot(document.getElementById("root")!).render(
    <Boundary>
      <App />
    </Boundary>,
  );
}
void start();
if (
  import.meta.env.PROD &&
  "serviceWorker" in navigator &&
  !("__TAURI_INTERNALS__" in window)
)
  void navigator.serviceWorker
    .register(import.meta.env.BASE_URL + "sw.js")
    .catch((e) => console.warn("Offline cache unavailable", e));
