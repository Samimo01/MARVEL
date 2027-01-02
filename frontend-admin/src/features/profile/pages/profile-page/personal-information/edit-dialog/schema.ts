import { z } from "zod";
import type { Translator } from "@/i18n";

export const createPersonalInfoSchema = (t: Translator) =>
  z.object({
    firstName: z
      .string()
      .trim()
      .min(2, t("personal.validation.nameMinLength", { min: 2 })),
    lastName: z
      .string()
      .trim()
      .min(2, t("personal.validation.nameMinLength", { min: 2 })),
    email: z
      .string()
      .trim()
      .min(1, t("personal.validation.emailRequired"))
      .email(t("personal.validation.emailInvalid")),
    phone: z
      .string()
      .trim()
      .regex(/^$|^0[567]\d{8}$/, t("personal.validation.phoneInvalid")),
  });

export type PersonalInfoFormData = z.infer<
  ReturnType<typeof createPersonalInfoSchema>
>;
