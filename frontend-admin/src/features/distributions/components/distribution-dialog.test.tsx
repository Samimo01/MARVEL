import { fireEvent, screen } from "@testing-library/react";
import DistributionDialog from "@/features/distributions/components/distribution-dialog";
import { renderWithToast as render } from "@/test/render-with-toast";
import i18n from "@/i18n/config";

const beneficiary = {
  id_ben_file: "ben-1",
  status: "activated" as const,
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
    nature_need: null,
    address: null,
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

describe("DistributionDialog", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("requires beneficiary, stock and quantity", () => {
    render(
      <DistributionDialog
        open
        onOpenChange={vi.fn()}
        distribution={null}
        beneficiaries={[beneficiary]}
        stocks={[]}
        onSave={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "Créer" })).toBeDisabled();
  });

  it("submits beneficiary, date and stock line", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <DistributionDialog
        open
        onOpenChange={vi.fn()}
        distribution={null}
        beneficiaries={[beneficiary]}
        stocks={[
          {
            id_stock: "stock-1",
            id_object: "object-1",
            title: "Riz",
            object_type: "Alimentaire",
            category: "Alimentaire",
            available_quantity: "12",
            limit_alert: null,
          },
        ]}
        onSave={onSave}
      />,
    );

    const comboboxes = screen.getAllByRole("combobox");
    fireEvent.change(comboboxes[0], { target: { value: "ben-1" } });
    fireEvent.change(comboboxes[1], { target: { value: "stock-1" } });
    fireEvent.change(screen.getByRole("spinbutton"), {
      target: { value: "12" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Créer" }));

    await vi.waitFor(() =>
      expect(onSave).toHaveBeenCalledWith({
        id_ben_file: "ben-1",
        distribution_date: null,
        lines: [{ id_stock: "stock-1", quantity: "12" }],
      }),
    );
  });

  it("shows save errors", async () => {
    const onSave = vi.fn().mockRejectedValue(new Error("Stock insuffisant."));
    render(
      <DistributionDialog
        open
        onOpenChange={vi.fn()}
        distribution={null}
        beneficiaries={[beneficiary]}
        stocks={[
          {
            id_stock: "stock-1",
            id_object: "object-1",
            title: "Riz",
            object_type: "Alimentaire",
            category: "Alimentaire",
            available_quantity: "12",
            limit_alert: null,
          },
        ]}
        onSave={onSave}
      />,
    );

    const comboboxes = screen.getAllByRole("combobox");
    fireEvent.change(comboboxes[0], { target: { value: "ben-1" } });
    fireEvent.change(comboboxes[1], { target: { value: "stock-1" } });
    fireEvent.change(screen.getByRole("spinbutton"), {
      target: { value: "12" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Créer" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Stock insuffisant.",
    );
  });
});
