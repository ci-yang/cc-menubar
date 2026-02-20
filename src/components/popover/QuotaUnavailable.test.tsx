import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { QuotaUnavailable } from "./QuotaUnavailable";

describe("QuotaUnavailable", () => {
  it("renders fallback text", () => {
    render(<QuotaUnavailable />);
    expect(screen.getByText("Quota unavailable")).toBeInTheDocument();
  });
});
