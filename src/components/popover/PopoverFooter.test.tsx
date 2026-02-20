import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { invoke } from "@tauri-apps/api/core";
import { PopoverFooter } from "./PopoverFooter";

describe("PopoverFooter", () => {
  it("renders Open Dashboard button", () => {
    render(<PopoverFooter />);
    expect(
      screen.getByRole("button", { name: /open dashboard/i }),
    ).toBeInTheDocument();
  });

  it("invokes open_dashboard on click", () => {
    render(<PopoverFooter />);
    fireEvent.click(screen.getByRole("button", { name: /open dashboard/i }));
    expect(invoke).toHaveBeenCalledWith("open_dashboard");
  });
});
