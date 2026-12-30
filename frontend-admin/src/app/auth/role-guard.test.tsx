import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import RoleGuard from "@/app/auth/role-guard";
import { ROLE } from "@/app/auth/permissions";
import { SessionProvider, type UserSession } from "@/app/auth/session-context";

function sessionWithRoles(roles: string[]): UserSession {
  return {
    id_user: "user-id",
    user: {
      id_user: "user-id",
      firstname: "Ada",
      lastname: "Admin",
      email: "ada@example.com",
      active: true,
      created_at: "2026-01-01T00:00:00Z",
    },
    roles,
  };
}

function renderGuard(roles: string[], allowedRoles: string[]) {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <SessionProvider session={sessionWithRoles(roles)}>
        <Routes>
          <Route
            path="/"
            element={
              <RoleGuard roles={allowedRoles}>
                <h1>Contenu autorisé</h1>
              </RoleGuard>
            }
          />
          <Route path="/access-denied" element={<h1>Accès refusé</h1>} />
        </Routes>
      </SessionProvider>
    </MemoryRouter>,
  );
}

describe("RoleGuard", () => {
  it("renders children for an allowed role", () => {
    renderGuard([ROLE.stock], [ROLE.stock, ROLE.administrator]);

    expect(
      screen.getByRole("heading", { name: "Contenu autorisé" }),
    ).toBeInTheDocument();
  });

  it("renders children for a combination of active roles", () => {
    renderGuard(
      [ROLE.volunteer, ROLE.collection, ROLE.treasurer],
      [ROLE.collection],
    );

    expect(
      screen.getByRole("heading", { name: "Contenu autorisé" }),
    ).toBeInTheDocument();
  });

  it("redirects to access denied when no role matches", () => {
    renderGuard([ROLE.volunteer], [ROLE.administrator]);

    expect(
      screen.getByRole("heading", { name: "Accès refusé" }),
    ).toBeInTheDocument();
  });
});
