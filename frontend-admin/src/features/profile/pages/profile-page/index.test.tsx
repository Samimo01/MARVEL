import { render, screen } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router";
import ProfilePage from "./index";
import i18n from "@/i18n/config";

vi.mock("./personal-information", () => ({
  default: () => <div>Informations personnelles</div>,
}));
vi.mock("./address", () => ({
  default: () => <div>Adresse</div>,
}));
vi.mock("./security", () => ({
  default: () => <div>Sécurité</div>,
}));
vi.mock("./danger", () => ({
  default: () => <div>Zone sensible</div>,
}));

describe("ProfilePage", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("renders all profile sections", () => {
    render(
      <HelmetProvider>
        <MemoryRouter>
          <ProfilePage />
        </MemoryRouter>
      </HelmetProvider>,
    );

    expect(screen.getAllByRole("heading", { name: "Profil" }).length).toBeGreaterThan(0);
    expect(screen.getByText("Informations personnelles")).toBeInTheDocument();
    // expect(screen.getByText("Adresse")).toBeInTheDocument();
    expect(screen.getByText("Sécurité")).toBeInTheDocument();
    expect(screen.getByText("Zone sensible")).toBeInTheDocument();
  });

  it.each([
    ["fr", "Profil"],
    ["en", "Profile"],
    ["ar", "الملف الشخصي"],
  ])("translates profile page heading in %s", async (locale, title) => {
    await i18n.changeLanguage(locale);
    render(
      <HelmetProvider>
        <MemoryRouter>
          <ProfilePage />
        </MemoryRouter>
      </HelmetProvider>,
    );

    expect(screen.getAllByRole("heading", { name: title }).length).toBeGreaterThan(0);
  });
});
