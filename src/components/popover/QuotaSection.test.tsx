import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { QuotaSection } from "./QuotaSection";
import type { QuotaInfo } from "@/types/stats";

const mockQuota: QuotaInfo = {
  available: true,
  sessionPct: 42,
  sessionReset: "2h 15m",
  weekAllPct: 85,
  weekAllReset: "3d 12h",
  weekSonnetPct: 96,
  weekSonnetReset: "3d 12h",
};

describe("QuotaSection", () => {
  it("renders QUOTA title", () => {
    render(<QuotaSection quota={mockQuota} />);
    expect(screen.getByText("QUOTA")).toBeInTheDocument();
  });

  it("renders three progress bars", () => {
    render(<QuotaSection quota={mockQuota} />);
    expect(screen.getByText("Session")).toBeInTheDocument();
    expect(screen.getByText("All")).toBeInTheDocument();
    expect(screen.getByText("Sonnet")).toBeInTheDocument();
  });

  it("renders percentage values", () => {
    render(<QuotaSection quota={mockQuota} />);
    expect(screen.getByText("42%")).toBeInTheDocument();
    expect(screen.getByText("85%")).toBeInTheDocument();
    expect(screen.getByText("96%")).toBeInTheDocument();
  });
});
