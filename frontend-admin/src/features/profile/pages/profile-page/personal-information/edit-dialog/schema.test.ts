import { getTranslations } from "@/i18n";
import i18n from "@/i18n/config";
import { createPersonalInfoSchema } from "./schema";

describe("personalInfoSchema", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("accepts valid personal information", () => {
    const schema = createPersonalInfoSchema(getTranslations("profile"));
    expect(
      schema.parse({
        firstName: "Ada",
        lastName: "Admin",
        email: "ada@example.com",
        phone: "0612345678",
      }),
    ).toEqual({
      firstName: "Ada",
      lastName: "Admin",
      email: "ada@example.com",
      phone: "0612345678",
    });
  });

  it("rejects invalid names, email and Algerian phone format", () => {
    const result = createPersonalInfoSchema(getTranslations("profile")).safeParse({
      firstName: "",
      lastName: "A",
      email: "invalid",
      phone: "0123456789",
    });

    expect(result.success).toBe(false);
  });

  it("allows an empty optional phone", () => {
    const schema = createPersonalInfoSchema(getTranslations("profile"));
    expect(
      schema.parse({
        firstName: "Ada",
        lastName: "Admin",
        email: "ada@example.com",
        phone: "",
      }).phone,
    ).toBe("");
  });

  it.each([
    ["fr", "Ce champ doit contenir au moins 2 caractères."],
    ["en", "This field must contain at least 2 characters."],
    ["ar", "يجب ألا يقل هذا الحقل عن 2 أحرف."],
  ])("localizes personal information validation in %s", async (locale, message) => {
    await i18n.changeLanguage(locale);
    const result = createPersonalInfoSchema(getTranslations("profile")).safeParse({
      firstName: "A",
      lastName: "Admin",
      email: "ada@example.com",
      phone: "",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe(message);
    }
  });
});
