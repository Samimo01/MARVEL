import { fireEvent, render, screen } from "@testing-library/react";
import RequestTable from "@/features/requests/components/request-table";
import i18n from "@/i18n/config";

function makeRequest(status: "Submissive" | "In_progress") {
  return {
    request_type: "volunteer" as const,
    request: {
      id_volunt_req: "vol-12345678",
      request_at: "2026-01-01T10:00:00Z",
      status,
      reply_at: null,
      reason: null,
      id_user_response: null,
      id_user_request: "user-12345678",
      availability: "Weekends",
      skills: ["Logistique"],
      motivations: "Aider",
    },
  };
}

describe("RequestTable", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("renders a submitted volunteer request with its review action", () => {
    const row = makeRequest("Submissive");
    const onReview = vi.fn();
    render(
      <RequestTable
        rows={[row]}
        loading={false}
        actionLoading={false}
        onDetail={vi.fn()}
        onReview={onReview}
        onApprove={vi.fn()}
        onReject={vi.fn()}
        onComplement={vi.fn()}
      />,
    );

    expect(screen.getByText("Bénévolat")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Prendre en charge" }));
    expect(onReview).toHaveBeenCalledWith(row);
  });

  it("offers approve, reject and complement for an in-progress request", () => {
    const row = makeRequest("In_progress");
    const callbacks = {
      onApprove: vi.fn(),
      onReject: vi.fn(),
      onComplement: vi.fn(),
    };
    render(
      <RequestTable
        rows={[row]}
        loading={false}
        actionLoading={false}
        onDetail={vi.fn()}
        onReview={vi.fn()}
        {...callbacks}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Approuver" }));
    fireEvent.click(screen.getByRole("button", { name: "Refuser" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Demander un complément" }),
    );
    expect(callbacks.onApprove).toHaveBeenCalledWith(row);
    expect(callbacks.onReject).toHaveBeenCalledWith(row);
    expect(callbacks.onComplement).toHaveBeenCalledWith(row);
  });

  it("disables decision actions while another action is pending", () => {
    render(
      <RequestTable
        rows={[makeRequest("In_progress")]}
        loading={false}
        actionLoading
        onDetail={vi.fn()}
        onReview={vi.fn()}
        onApprove={vi.fn()}
        onReject={vi.fn()}
        onComplement={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Approuver" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Refuser" })).toBeDisabled();
  });
});
