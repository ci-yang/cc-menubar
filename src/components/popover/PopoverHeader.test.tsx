import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PopoverHeader } from "./PopoverHeader";

describe("PopoverHeader", () => {
  it("renders app name", () => {
    render(<PopoverHeader lastUpdated={null} />);
    expect(screen.getByText("CC Menubar")).toBeInTheDocument();
  });

  it("shows 'Updated Never' when lastUpdated is null", () => {
    render(<PopoverHeader lastUpdated={null} />);
    expect(screen.getByText("Updated Never")).toBeInTheDocument();
  });

  it("shows 'Updated just now' for recent date", () => {
    render(<PopoverHeader lastUpdated={new Date()} />);
    expect(screen.getByText("Updated just now")).toBeInTheDocument();
  });

  it("shows 'Updating...' when isUpdating is true", () => {
    render(<PopoverHeader lastUpdated={new Date()} isUpdating />);
    expect(screen.getByText("Updating...")).toBeInTheDocument();
  });

  it("applies animate-pulse class when updating", () => {
    const { container } = render(
      <PopoverHeader lastUpdated={new Date()} isUpdating />,
    );
    const dot = container.querySelector(".animate-pulse");
    expect(dot).toBeInTheDocument();
  });
});
