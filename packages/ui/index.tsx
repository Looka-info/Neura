import * as D from "@radix-ui/react-dialog";
import {
  X,
  FileText,
  BrainCircuit,
  Network,
  ScanEye,
  Layers,
  Workflow,
  BookOpen,
  Orbit,
  Bot,
  Lightbulb,
  Target,
  Code2,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode, ButtonHTMLAttributes } from "react";
const icons = [
  FileText,
  BrainCircuit,
  Network,
  Layers,
  ScanEye,
  Orbit,
  BookOpen,
  Bot,
  Workflow,
  Lightbulb,
  Target,
  Code2,
];
export function Glyph({ i, color }: { i: number; color: string }) {
  const I = icons[i % icons.length];
  return <I style={{ color }} />;
}
export function Btn({
  icon: I,
  title,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: LucideIcon;
  title: string;
}) {
  return (
    <button aria-label={title} title={title} {...props}>
      <I />
    </button>
  );
}
export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  return (
    <D.Root open onOpenChange={close}>
      <D.Portal>
        <D.Overlay className="overlay" />
        <D.Content className="dialog" aria-describedby={undefined}>
          <header>
            <D.Title>{title}</D.Title>
            <D.Close asChild>
              <button aria-label="Close">
                <X />
              </button>
            </D.Close>
          </header>
          {children}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
export function download(name: string, data: string | Blob) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(
    typeof data === "string" ? new Blob([data], { type: "text/plain" }) : data,
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
export function Brand() {
  return (
    <strong className="brand">
      <img src={import.meta.env.BASE_URL + "mark.svg"} alt="" />
      NEURA
    </strong>
  );
}
