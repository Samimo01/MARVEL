import { fireEvent, screen, waitFor } from "@testing-library/react";
import NaturalDonationDialog from "@/features/natural-donations/components/natural-donation-dialog";
import { renderWithToast as render } from "@/test/render-with-toast";
import i18n from "@/i18n/config";

const validDonation = {
  id_don_n: "donation-1",
  status: "valid",
  recovery_mode: "Collect",
  collection_address: "12 rue du Test",
  created_at: "2026-01-01T10:00:00Z",
  items: [{
    id_nat: "item-1",
    description: "Cartons",
    declared_quantity: 3,
    received_quantity: 2,
    received_state: null,
    is_compliant: true,
  }],
};

describe("NaturalDonationDialog", () => {
  const actions = {
    onOpenChange: vi.fn(),
    onPlan: vi.fn().mockResolvedValue(undefined),
    onReception: vi.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    actions.onPlan.mockResolvedValue(undefined);
    actions.onReception.mockResolvedValue(undefined);
    await i18n.changeLanguage("fr");
  });

  it("renders loading and detail errors", () => {
    const { rerender } = render(
      <NaturalDonationDialog
        open
        onOpenChange={actions.onOpenChange}
        detail={null}
        loading
        error=""
        onPlan={actions.onPlan}
        onReception={actions.onReception}
      />,
    );
    expect(screen.getByText("Chargement…")).toBeInTheDocument();

    rerender(
      <NaturalDonationDialog
        open
        onOpenChange={actions.onOpenChange}
        detail={null}
        loading={false}
        error="Impossible de charger le don."
        onPlan={actions.onPlan}
        onReception={actions.onReception}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Impossible de charger le don.",
    );
  });

  it("plans a collection using the entered date and trimmed address", async () => {
    render(
      <NaturalDonationDialog
        open
        onOpenChange={actions.onOpenChange}
        detail={validDonation}
        loading={false}
        error=""
        onPlan={actions.onPlan}
        onReception={actions.onReception}
      />,
    );
    const dateInput = document.body.querySelector<HTMLInputElement>(
      'input[type="datetime-local"]',
    );
    expect(dateInput).not.toBeNull();
    if (dateInput) {
      fireEvent.change(dateInput, { target: { value: "2026-01-10T10:00" } });
    }
    fireEvent.change(screen.getByPlaceholderText("Adresse de collecte"), {
      target: { value: "  12 rue du Test  " },
    });

    expect(screen.getByRole("button", { name: "Planifier" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Planifier" }));

    await waitFor(() =>
      expect(actions.onPlan).toHaveBeenCalledWith(
        new Date("2026-01-10T10:00").toISOString(),
        "12 rue du Test",
      ),
    );
    expect(actions.onOpenChange).toHaveBeenCalledWith(false);
  });

  it("saves item reception data and includes a reason when noncompliant", async () => {
    render(
      <NaturalDonationDialog
        open
        onOpenChange={actions.onOpenChange}
        detail={validDonation}
        loading={false}
        error=""
        onPlan={actions.onPlan}
        onReception={actions.onReception}
      />,
    );

    fireEvent.change(screen.getByRole("combobox", { name: "État reçu" }), {
      target: { value: "Good" },
    });
    fireEvent.click(screen.getByLabelText("Conforme"));
    fireEvent.change(screen.getByPlaceholderText("Motif de non-conformité"), {
      target: { value: "  Emballage endommagé  " },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Enregistrer la réception" }),
    );

    await waitFor(() =>
      expect(actions.onReception).toHaveBeenCalledWith("item-1", {
        received_quantity: 2,
        received_state: "Good",
        is_compliant: false,
        non_compliant_reason: "Emballage endommagé",
      }),
    );
  });

  it("displays reception action failures", async () => {
    actions.onReception.mockRejectedValue(new Error("Enregistrement refusé."));
    render(
      <NaturalDonationDialog
        open
        onOpenChange={actions.onOpenChange}
        detail={validDonation}
        loading={false}
        error=""
        onPlan={actions.onPlan}
        onReception={actions.onReception}
      />,
    );
    fireEvent.change(screen.getByRole("combobox", { name: "État reçu" }), {
      target: { value: "Good" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Enregistrer la réception" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Enregistrement refusé.",
    );
  });
});
