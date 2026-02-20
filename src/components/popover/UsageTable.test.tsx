import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { UsageTable } from "./UsageTable";

const rows = [
  { label: "Today", tokens: 15_234, cost: 1.52 },
  { label: "Week", tokens: 120_000, cost: 12.0 },
  { label: "Period", tokens: 2_500_000, cost: 250.0 },
];

describe("UsageTable", () => {
  it("renders column headers", () => {
    render(<UsageTable rows={rows} />);
    expect(screen.getByText("TOKENS")).toBeInTheDocument();
    expect(screen.getByText("COST")).toBeInTheDocument();
  });

  it("renders all row labels", () => {
    render(<UsageTable rows={rows} />);
    expect(screen.getByText("Today")).toBeInTheDocument();
    expect(screen.getByText("Week")).toBeInTheDocument();
    expect(screen.getByText("Period")).toBeInTheDocument();
  });

  it("formats token counts", () => {
    render(<UsageTable rows={rows} />);
    expect(screen.getByText("15.2K")).toBeInTheDocument();
    expect(screen.getByText("120.0K")).toBeInTheDocument();
    expect(screen.getByText("2.5M")).toBeInTheDocument();
  });

  it("formats cost values", () => {
    render(<UsageTable rows={rows} />);
    expect(screen.getByText("$1.52")).toBeInTheDocument();
    expect(screen.getByText("$12.00")).toBeInTheDocument();
    expect(screen.getByText("$250.00")).toBeInTheDocument();
  });

  it("shows reset days when provided", () => {
    render(<UsageTable rows={rows} resetDays={14} />);
    expect(screen.getByText("Resets in 14 days")).toBeInTheDocument();
  });

  it("hides reset info when not provided", () => {
    render(<UsageTable rows={rows} />);
    expect(screen.queryByText(/Resets in/)).not.toBeInTheDocument();
  });
});
