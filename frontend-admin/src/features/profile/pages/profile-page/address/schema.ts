import { z } from "zod";
import type { Translator } from "@/i18n";

export const createAddressSchema = (t: Translator) =>
  z.object({
    country: z.string().trim().min(1, t("address.validation.countryRequired")),
    cityState: z
      .string()
      .trim()
      .min(1, t("address.validation.cityStateRequired")),
    postalCode: z
      .string()
      .trim()
      .min(1, t("address.validation.postalCodeRequired")),
    taxId: z.string().trim().min(1, t("address.validation.taxIdRequired")),
  });

export type AddressFormData = z.infer<ReturnType<typeof createAddressSchema>>;
