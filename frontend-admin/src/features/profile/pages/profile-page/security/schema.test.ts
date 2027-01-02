import { getTranslations } from "@/i18n";
import i18n from "@/i18n/config";
import { createChangePasswordSchema } from "./schema";

describe("changePasswordSchema", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("accepts valid password changes", () => {
    const schema = createChangePasswordSchema(getTranslations("profile"));
    expect(
      schema.parse({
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
    const schema = createChangePasswordSchema(getTranslations("profile"));
    expect(
      schema.safeParse({
        currentPassword: "Old-password-1",
        newPassword: "New-password-2",
        confirmPassword: "Different-password",
      }).success,
    ).toBe(false);
  });

  it("rejects a short new password and reuse of the current password", () => {
    const schema = createChangePasswordSchema(getTranslations("profile"));
    expect(
      schema.safeParse({
        currentPassword: "Old-password-1",
        newPassword: "old",
        confirmPassword: "old",
      }).success,
    ).toBe(false);
    expect(
      schema.safeParse({
        currentPassword: "Same-password-1",
        newPassword: "Same-password-1",
        confirmPassword: "Same-password-1",
      }).success,
    ).toBe(false);
  });

  it.each([
    ["fr", "Le nouveau mot de passe doit contenir au moins 8 caractères."],
    ["en", "The new password must contain at least 8 characters."],
    ["ar", "يجب ألا تقل كلمة المرور الجديدة عن 8 أحرف."],
  ])("localizes password validation errors in %s", async (locale, message) => {
    await i18n.changeLanguage(locale);
    const result = createChangePasswordSchema(getTranslations("profile")).safeParse({
      currentPassword: "Old-password-1",
      newPassword: "short",
      confirmPassword: "short",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe(message);
    }
  });
});
