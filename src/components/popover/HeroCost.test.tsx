import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { HeroCost } from "./HeroCost";

describe("HeroCost", () => {
  it("renders formatted cost", () => {
    render(<HeroCost cost={12.5} />);
    expect(screen.getByText("$12.50")).toBeInTheDocument();
  });

  it("renders zero cost", () => {
    render(<HeroCost cost={0} />);
    expect(screen.getByText("$0.00")).toBeInTheDocument();
  });

  it("shows Today's Cost label", () => {
    render(<HeroCost cost={1} />);
    expect(screen.getByText("Today's Cost")).toBeInTheDocument();
  });
});
