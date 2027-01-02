import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DataLoadError } from "@/components/shared/data-load-error";

describe("DataLoadError", () => {
  it("announces the load error and invokes the retry action", () => {
    const onRetry = vi.fn();

    render(
      <DataLoadError
        message="Données indisponibles."
        retryLabel="Réessayer"
        onRetry={onRetry}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Données indisponibles.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("disables retry while data is loading", () => {
    render(
      <DataLoadError
        message="Données indisponibles."
        retryLabel="Réessayer"
        onRetry={vi.fn()}
        isRetrying
      />,
    );

    expect(screen.getByRole("button", { name: "Réessayer" })).toBeDisabled();
  });
});
