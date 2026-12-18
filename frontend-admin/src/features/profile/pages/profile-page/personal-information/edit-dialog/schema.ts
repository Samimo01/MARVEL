import { z } from "zod";

export const personalInfoSchema = z.object({
  firstName: z.string().trim().min(2, "Le prénom doit contenir au moins 2 caractères"),
  lastName: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères"),
  email: z
    .string()
    .trim()
    .min(1, "L'adresse e-mail est obligatoire")
    .email("Veuillez saisir une adresse e-mail valide"),
  phone: z
    .string()
    .trim()
    .regex(/^$|^0[567]\d{8}$/, "Le téléphone doit commencer par 05, 06 ou 07"),
});

export type PersonalInfoFormData = z.infer<typeof personalInfoSchema>;
