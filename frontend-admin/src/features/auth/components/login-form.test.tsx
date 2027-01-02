import { fireEvent, render, screen } from "@testing-library/react";
import LoginForm from "@/features/auth/components/login-form";
import i18n from "@/i18n/config";

function renderForm(overrides: Partial<React.ComponentProps<typeof LoginForm>> = {}) {
  const props: React.ComponentProps<typeof LoginForm> = {
    email: "",
    password: "",
    rememberMe: false,
    pending: false,
    error: "",
    onEmailChange: vi.fn(),
    onPasswordChange: vi.fn(),
    onRememberMeChange: vi.fn(),
    onSubmit: vi.fn(),
    ...overrides,
  };

  return { ...render(<LoginForm {...props} />), props };
}

describe("LoginForm", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("renders and submits the login fields", () => {
    const { props } = renderForm({
      email: "admin@example.com",
      password: "secret",
    });

    fireEvent.submit(screen.getByRole("button", { name: "Se connecter" }).closest("form")!);

    expect(props.onSubmit).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["fr", "Adresse e-mail", "Mot de passe", "Se connecter"],
    ["en", "Email address", "Password", "Sign in"],
    ["ar", "البريد الإلكتروني", "كلمة المرور", "تسجيل الدخول"],
  ])("translates the login form in %s", async (locale, email, password, submit) => {
    await i18n.changeLanguage(locale);
    renderForm();

    expect(screen.getByLabelText(email)).toBeInTheDocument();
    expect(screen.getByLabelText(password)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: submit })).toBeInTheDocument();
  });

  it("reports email and password changes", () => {
    const { props } = renderForm();

    fireEvent.change(screen.getByLabelText("Adresse e-mail"), {
      target: { value: "admin@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Mot de passe"), {
      target: { value: "secret" },
    });

    expect(props.onEmailChange).toHaveBeenCalledWith("admin@example.com");
    expect(props.onPasswordChange).toHaveBeenCalledWith("secret");
  });

  it("displays API errors", () => {
    renderForm({ error: "Adresse e-mail ou mot de passe incorrect." });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Adresse e-mail ou mot de passe incorrect.",
    );
  });

  it("disables controls while a login is pending", () => {
    renderForm({ pending: true });

    expect(screen.getByLabelText("Adresse e-mail")).toBeDisabled();
    expect(screen.getByLabelText("Mot de passe")).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Connexion en cours…" }),
    ).toBeDisabled();
  });
});
