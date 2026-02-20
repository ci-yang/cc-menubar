import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { SparklineRow } from "./SparklineRow";

// Recharts uses SVG; we test surrounding text and structure
describe("SparklineRow", () => {
  it("renders 7-Day Trend label", () => {
    render(<SparklineRow dailyCosts={[1, 2, 3]} cacheRatio={0.5} />);
    expect(screen.getByText("7-Day Trend")).toBeInTheDocument();
  });

  it("renders Cache label", () => {
    render(<SparklineRow dailyCosts={[1, 2, 3]} cacheRatio={0.82} />);
    expect(screen.getByText("Cache")).toBeInTheDocument();
  });

  it("displays cache percentage", () => {
    render(<SparklineRow dailyCosts={[]} cacheRatio={0.82} />);
    expect(screen.getByText("82%")).toBeInTheDocument();
  });

  it("rounds cache percentage", () => {
    render(<SparklineRow dailyCosts={[]} cacheRatio={0.777} />);
    expect(screen.getByText("78%")).toBeInTheDocument();
  });

  it("shows dashed line when no daily costs", () => {
    const { container } = render(
      <SparklineRow dailyCosts={[]} cacheRatio={0} />,
    );
    const dashedLine = container.querySelector(".border-dashed");
    expect(dashedLine).toBeInTheDocument();
  });

  it("renders chart container when data exists", () => {
    const { container } = render(
      <SparklineRow dailyCosts={[1, 2, 3]} cacheRatio={0.5} />,
    );
    // Recharts renders inside a ResponsiveContainer wrapper
    const dashedLine = container.querySelector(".border-dashed");
    expect(dashedLine).not.toBeInTheDocument();
  });
});
