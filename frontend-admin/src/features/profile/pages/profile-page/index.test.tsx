import { render, screen } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router";
import ProfilePage from "./index";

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
    expect(screen.getByText("Adresse")).toBeInTheDocument();
    expect(screen.getByText("Sécurité")).toBeInTheDocument();
    expect(screen.getByText("Zone sensible")).toBeInTheDocument();
  });
});
