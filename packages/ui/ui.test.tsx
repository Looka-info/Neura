// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Btn } from "./index";
import { Plus } from "lucide-react";
it("provides an accessible button name and click action", () => {
  const action = vi.fn();
  render(<Btn title="Add note" icon={Plus} onClick={action} />);
  fireEvent.click(screen.getByRole("button", { name: "Add note" }));
  expect(action).toHaveBeenCalledOnce();
});
