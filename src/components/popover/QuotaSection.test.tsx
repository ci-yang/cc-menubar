import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { QuotaSection } from "./QuotaSection";
import type { QuotaInfo } from "@/types/stats";

const mockQuota: QuotaInfo = {
  available: true,
  quotas: [
    { label: "Session (5h)", pct: 8, reset: "02/22 08:00" },
    { label: "Weekly (all)", pct: 25, reset: "02/27 10:00" },
    { label: "Weekly (Sonnet)", pct: 27, reset: "02/25 11:00" },
  ],
};

describe("QuotaSection", () => {
  it("renders QUOTA title", () => {
    render(<QuotaSection quota={mockQuota} />);
    expect(screen.getByText("QUOTA")).toBeInTheDocument();
  });

  it("renders three progress bars", () => {
    render(<QuotaSection quota={mockQuota} />);
    expect(screen.getByText("Session (5h)")).toBeInTheDocument();
    expect(screen.getByText("Weekly (all)")).toBeInTheDocument();
    expect(screen.getByText("Weekly (Sonnet)")).toBeInTheDocument();
  });

  it("renders percentage values", () => {
    render(<QuotaSection quota={mockQuota} />);
    expect(screen.getByText("8%")).toBeInTheDocument();
    expect(screen.getByText("25%")).toBeInTheDocument();
    expect(screen.getByText("27%")).toBeInTheDocument();
  });
});
