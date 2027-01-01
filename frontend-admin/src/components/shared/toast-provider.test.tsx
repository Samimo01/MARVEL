import { act, fireEvent, screen } from "@testing-library/react";
import { useToast } from "@/components/shared/toast-provider";
import { renderWithToast } from "@/test/render-with-toast";

function ToastActions() {
  const { showToast } = useToast();
  return (
    <>
      <button
        type="button"
        onClick={() =>
          showToast({ type: "success", message: "Action réussie." })
        }
      >
        Réussite
      </button>
      <button
        type="button"
        onClick={() => showToast({ type: "error", message: "Action refusée." })}
      >
        Échec
      </button>
    </>
  );
}

describe("ToastProvider", () => {
  it("renders distinct accessible success and error feedback", () => {
    renderWithToast(<ToastActions />);

    fireEvent.click(screen.getByRole("button", { name: "Réussite" }));
    fireEvent.click(screen.getByRole("button", { name: "Échec" }));

    expect(screen.getByRole("status")).toHaveTextContent("Action réussie.");
    expect(screen.getByRole("status")).toHaveClass("border-green-500");
    expect(screen.getByRole("alert")).toHaveTextContent("Action refusée.");
    expect(screen.getByRole("alert")).toHaveClass("border-red-500");
    expect(screen.getByRole("status")).toHaveClass("animate-in");
    expect(screen.getByRole("alert")).toHaveClass("bg-red-50");
    expect(screen.getByRole("status").parentElement).toHaveClass(
      "bottom-4",
      "sm:end-4",
    );
  });

  it("plays an exit animation before dismissing a toast", async () => {
    vi.useFakeTimers();
    try {
      renderWithToast(<ToastActions />);
      fireEvent.click(screen.getByRole("button", { name: "Réussite" }));

      await act(() => vi.advanceTimersByTimeAsync(5_000));
      expect(screen.getByRole("status")).toHaveClass("animate-out");

      await act(() => vi.advanceTimersByTimeAsync(200));
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});
