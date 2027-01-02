import { z } from "zod";
import type { Translator } from "@/i18n";

export const createChangePasswordSchema = (t: Translator) =>
  z
    .object({
      currentPassword: z
        .string()
        .trim()
        .min(1, t("password.validation.currentRequired")),
      newPassword: z
        .string()
        .trim()
        .min(8, t("password.validation.newMinLength", { min: 8 })),
      confirmPassword: z
        .string()
        .trim()
        .min(1, t("password.validation.confirmRequired")),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: t("password.validation.mismatch"),
      path: ["confirmPassword"],
    })
    .refine((data) => data.currentPassword !== data.newPassword, {
      message: t("password.validation.mustDiffer"),
      path: ["newPassword"],
    });

export type ChangePasswordFormData = z.infer<
  ReturnType<typeof createChangePasswordSchema>
>;
