import { personalInfoSchema } from "./schema";

describe("personalInfoSchema", () => {
  it("accepts valid personal information", () => {
    expect(
      personalInfoSchema.parse({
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
    const result = personalInfoSchema.safeParse({
      firstName: "",
      lastName: "A",
      email: "invalid",
      phone: "0123456789",
    });

    expect(result.success).toBe(false);
  });

  it("allows an empty optional phone", () => {
    expect(
      personalInfoSchema.parse({
        firstName: "Ada",
        lastName: "Admin",
        email: "ada@example.com",
        phone: "",
      }).phone,
    ).toBe("");
  });
});
