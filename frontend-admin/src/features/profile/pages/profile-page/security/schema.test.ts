import { changePasswordSchema } from "./schema";

describe("changePasswordSchema", () => {
  it("accepts valid password changes", () => {
    expect(
      changePasswordSchema.parse({
        currentPassword: "Old-password-1",
        newPassword: "New-password-2",
        confirmPassword: "New-password-2",
      }),
    ).toEqual({
      currentPassword: "Old-password-1",
      newPassword: "New-password-2",
      confirmPassword: "New-password-2",
    });
  });

  it("rejects mismatched passwords", () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "Old-password-1",
        newPassword: "New-password-2",
        confirmPassword: "Different-password",
      }).success,
    ).toBe(false);
  });

  it("rejects a short new password and reuse of the current password", () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "Old-password-1",
        newPassword: "old",
        confirmPassword: "old",
      }).success,
    ).toBe(false);
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "Same-password-1",
        newPassword: "Same-password-1",
        confirmPassword: "Same-password-1",
      }).success,
    ).toBe(false);
  });
});
