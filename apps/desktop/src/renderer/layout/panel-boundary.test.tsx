// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { useState, type JSX } from "react";
import { describe, expect, it, vi } from "vitest";
import { PanelBoundary } from "./panel-boundary.tsx";

let explode = true;
const Fragile = (): JSX.Element => {
  if (explode) throw new Error("boom in C:\\Users\\x\\file");
  return <p>panel content</p>;
};

const Neighbour = (): JSX.Element => {
  const [count, setCount] = useState(0);
  return (
    <button
      onClick={() => {
        setCount(count + 1);
      }}
      type="button"
    >{`clicks ${String(count)}`}</button>
  );
};

describe("panel boundary (M0-B9)", () => {
  it("contains a crash to its panel, reports it and recovers on retry", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const onError = vi.fn();
    render(
      <div>
        <PanelBoundary
          message="painel com erro"
          name="side-panel"
          onError={onError}
          retryLabel="tentar"
        >
          <Fragile />
        </PanelBoundary>
        <Neighbour />
      </div>,
    );
    expect(screen.getByRole("alert").textContent).toContain("painel com erro");
    expect(onError).toHaveBeenCalledWith("side-panel", expect.any(Error));

    fireEvent.click(screen.getByText("clicks 0"));
    expect(screen.getByText("clicks 1")).toBeTruthy();

    explode = false;
    fireEvent.click(screen.getByText("tentar"));
    expect(screen.getByText("panel content")).toBeTruthy();
  });
});
