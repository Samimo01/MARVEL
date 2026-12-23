import { z } from "zod";

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().trim().min(1, "Le mot de passe actuel est obligatoire"),
    newPassword: z
      .string()
      .trim()
      .min(8, "Le nouveau mot de passe doit contenir au moins 8 caractères"),
    confirmPassword: z
      .string()
      .trim()
      .min(1, "Veuillez confirmer le nouveau mot de passe"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Les mots de passe ne correspondent pas",
    path: ["confirmPassword"],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "Le nouveau mot de passe doit être différent du mot de passe actuel",
    path: ["newPassword"],
  });

export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;
