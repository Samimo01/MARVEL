import {
  BACKOFFICE_ROLES,
  ROLE,
  canAccessPage,
  hasAnyRole,
} from "@/app/auth/permissions";

describe("permissions", () => {
  it("recognizes all back-office roles", () => {
    expect(BACKOFFICE_ROLES).toEqual([
      ROLE.collection,
      ROLE.stock,
      ROLE.treasurer,
      ROLE.administrator,
    ]);
  });

  it("allows all management roles to access the dashboard", () => {
    expect(canAccessPage([ROLE.stock], "dashboard")).toBe(true);
    expect(canAccessPage([ROLE.collection], "dashboard")).toBe(true);
    expect(canAccessPage([ROLE.treasurer], "dashboard")).toBe(true);
  });

  it("allows access when one role matches", () => {
    expect(
      hasAnyRole(
        [ROLE.volunteer, ROLE.stock],
        [ROLE.stock, ROLE.administrator],
      ),
    ).toBe(true);
  });

  it("combines multiple active roles", () => {
    expect(
      canAccessPage([ROLE.treasurer, ROLE.collection], "treasury"),
    ).toBe(true);
    expect(
      canAccessPage([ROLE.stock, ROLE.collection], "stock"),
    ).toBe(true);
  });

  it("denies pages outside the role scope", () => {
    expect(canAccessPage([ROLE.collection], "treasury")).toBe(false);
    expect(canAccessPage([ROLE.volunteer], "users")).toBe(false);
  });
});
