import { fireEvent, render, screen } from "@testing-library/react";
import BeneficiaryTable from "@/features/beneficiaries/components/beneficiary-table";
import i18n from "@/i18n/config";

function beneficiary(status: "activated" | "Suspended" | "Closed") {
  return {
    id_ben_file: "ben-1",
    status,
    created_at: "2026-01-01",
    beneficiary: {
      id_user: "user-1",
      firstname: "Ada",
      lastname: "Admin",
      nickname: null,
      email: "ada@example.com",
      tel: null,
    },
    origin_request: {
      id_help_req: "request-1",
      nature_need: "Nourriture",
      address: "Alger",
      request_at: "2026-01-01",
      status: "approved",
      reply_at: null,
      reason: null,
      help_request_type: null,
      denomination: null,
      registration_number: null,
      representative_name: null,
      representative_role: null,
      public_support: null,
      number_of_people: null,
      household_composition: null,
      employment_status: null,
      income: null,
    },
  };
}

describe("BeneficiaryTable", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("offers suspend and close actions for an active managed beneficiary", () => {
    const callbacks = {
      onDetail: vi.fn(),
      onSuspend: vi.fn(),
      onReactivate: vi.fn(),
      onClose: vi.fn(),
    };
    const row = beneficiary("activated");
    render(
      <BeneficiaryTable
        rows={[row]}
        loading={false}
        canManage
        {...callbacks}
      />,
    );

    expect(screen.getByText("Ada Admin")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Suspendre" }));
    fireEvent.click(screen.getByRole("button", { name: "Clôturer" }));
    fireEvent.click(screen.getByRole("button", { name: "Détail" }));

    expect(callbacks.onSuspend).toHaveBeenCalledWith(row);
    expect(callbacks.onClose).toHaveBeenCalledWith(row);
    expect(callbacks.onDetail).toHaveBeenCalledWith(row);
  });

  it("offers reactivate for suspended beneficiaries", () => {
    const onReactivate = vi.fn();
    const row = beneficiary("Suspended");
    render(
      <BeneficiaryTable
        rows={[row]}
        loading={false}
        canManage
        onDetail={vi.fn()}
        onSuspend={vi.fn()}
        onReactivate={onReactivate}
        onClose={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Réactiver" }));
    expect(onReactivate).toHaveBeenCalledWith(row);
  });

  it("hides management actions without permission", () => {
    render(
      <BeneficiaryTable
        rows={[beneficiary("activated")]}
        loading={false}
        canManage={false}
        onDetail={vi.fn()}
        onSuspend={vi.fn()}
        onReactivate={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(
      screen.queryByRole("button", { name: "Suspendre" }),
    ).not.toBeInTheDocument();
  });
});
