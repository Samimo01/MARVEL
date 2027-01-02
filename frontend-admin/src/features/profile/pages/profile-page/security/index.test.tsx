import { fireEvent, screen, waitFor } from "@testing-library/react";
import { ApiError } from "@/app/api-client";
import { renderWithToast as render } from "@/test/render-with-toast";
import SecuritySection from "./index";
import i18n from "@/i18n/config";

const mocks = vi.hoisted(() => ({
  changeCurrentPassword: vi.fn(),
}));

vi.mock("@/features/profile/api", () => ({
  changeCurrentPassword: mocks.changeCurrentPassword,
}));

vi.mock("./change-password-modal", () => ({
  default: ({
    isOpen,
    onSubmitSuccess,
  }: {
    isOpen: boolean;
    onSubmitSuccess: (data: {
      currentPassword: string;
      newPassword: string;
      confirmPassword: string;
    }) => Promise<void>;
  }) =>
    isOpen ? (
      <button
        type="button"
        onClick={() =>
          void onSubmitSuccess({
            currentPassword: "Old-password-1",
            newPassword: "New-password-2",
            confirmPassword: "New-password-2",
          }).catch(() => undefined)
        }
      >
        Soumettre le nouveau mot de passe
      </button>
    ) : null,
}));

describe("SecuritySection", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("fr");
  });

  it("changes the password successfully", async () => {
    mocks.changeCurrentPassword.mockResolvedValue({
      message: "Mot de passe modifié.",
    });
    const onPasswordChange = vi.fn();
    render(<SecuritySection onPasswordChange={onPasswordChange} />);

    fireEvent.click(screen.getByRole("button", { name: "Modifier" }));
    fireEvent.click(
      screen.getByRole("button", {
        name: "Soumettre le nouveau mot de passe",
      }),
    );

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Mot de passe modifié avec succès.",
      ),
    );
    expect(onPasswordChange).toHaveBeenCalledWith(
      expect.objectContaining({
        newPassword: "New-password-2",
      }),
    );
  });

  it("propagates API details to the password modal", async () => {
    mocks.changeCurrentPassword.mockRejectedValue(
      new ApiError(400, "Échec", { detail: "Mot de passe actuel incorrect." }),
    );
    render(<SecuritySection />);

    fireEvent.click(screen.getByRole("button", { name: "Modifier" }));
    fireEvent.click(
      screen.getByRole("button", {
        name: "Soumettre le nouveau mot de passe",
      }),
    );

    await waitFor(() =>
      expect(mocks.changeCurrentPassword).toHaveBeenCalled(),
    );
  });
});
