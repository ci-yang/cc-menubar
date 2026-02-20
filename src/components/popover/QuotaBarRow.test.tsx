import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { QuotaBarRow } from "./QuotaBarRow";

describe("QuotaBarRow", () => {
  it("renders label and percentage", () => {
    render(<QuotaBarRow label="Session" pct={42} reset="2h 15m" />);
    expect(screen.getByText("Session")).toBeInTheDocument();
    expect(screen.getByText("42%")).toBeInTheDocument();
  });

  it("renders 0% with green color", () => {
    const { container } = render(
      <QuotaBarRow label="All" pct={0} reset="—" />,
    );
    const fill = container.querySelector("[style]");
    expect(fill).toHaveStyle({ width: "0%" });
    expect(fill?.className).toContain("bg-chart-1");
  });

  it("renders 42% with green color", () => {
    const { container } = render(
      <QuotaBarRow label="Session" pct={42} reset="2h" />,
    );
    const fill = container.querySelector("[style]");
    expect(fill).toHaveStyle({ width: "42%" });
    expect(fill?.className).toContain("bg-chart-1");
  });

  it("renders 80% with warning color", () => {
    const { container } = render(
      <QuotaBarRow label="All" pct={80} reset="3d" />,
    );
    const fill = container.querySelector("[style]");
    expect(fill).toHaveStyle({ width: "80%" });
    expect(fill?.className).toContain("bg-warning");
  });

  it("renders 96% with destructive color", () => {
    const { container } = render(
      <QuotaBarRow label="Sonnet" pct={96} reset="3d" />,
    );
    const fill = container.querySelector("[style]");
    expect(fill).toHaveStyle({ width: "96%" });
    expect(fill?.className).toContain("bg-destructive");
  });

  it("clamps percentage at 100%", () => {
    const { container } = render(
      <QuotaBarRow label="Test" pct={120} reset="—" />,
    );
    const fill = container.querySelector("[style]");
    expect(fill).toHaveStyle({ width: "100%" });
    expect(screen.getByText("120%")).toBeInTheDocument();
  });
});
