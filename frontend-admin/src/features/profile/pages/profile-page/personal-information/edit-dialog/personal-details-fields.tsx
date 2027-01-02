"use client";

import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useTranslations } from "@/i18n";
import type { PersonalDetailsFieldsProps } from "./types";

export default function PersonalDetailsFields({
  register,
  errors,
}: PersonalDetailsFieldsProps) {
  const t = useTranslations("profile");
  return (
    <div className="space-y-4">
      <h3 className="text-base font-medium text-gray-800 dark:text-white/90">
        {t("personal.title")}
      </h3>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field data-invalid={Boolean(errors.firstName)}>
          <FieldLabel className="mb-1.5 block">
            {t("personal.firstName")} <span className="text-red-500">*</span>
          </FieldLabel>
          <Input
            {...register("firstName")}
            type="text"
            placeholder={t("personal.firstNamePlaceholder")}
            aria-invalid={errors.firstName ? "true" : undefined}
          />
          <FieldError errors={[errors.firstName]} />
        </Field>

        <Field data-invalid={Boolean(errors.lastName)}>
          <FieldLabel className="mb-1.5 block">
            {t("personal.lastName")} <span className="text-red-500">*</span>
          </FieldLabel>
          <Input
            {...register("lastName")}
            type="text"
            placeholder={t("personal.lastNamePlaceholder")}
            aria-invalid={errors.lastName ? "true" : undefined}
          />
          <FieldError errors={[errors.lastName]} />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field data-invalid={Boolean(errors.email)}>
          <FieldLabel className="mb-1.5 block">
            {t("personal.email")} <span className="text-red-500">*</span>
          </FieldLabel>
          <Input
            {...register("email")}
            type="email"
            placeholder={t("personal.emailPlaceholder")}
            aria-invalid={errors.email ? "true" : undefined}
          />
          <FieldError errors={[errors.email]} />
        </Field>

        <Field data-invalid={Boolean(errors.phone)}>
          <FieldLabel className="mb-1.5 block">
            {t("personal.phone")} <span className="text-red-500">*</span>
          </FieldLabel>
          <Input
            {...register("phone")}
            type="text"
            placeholder={t("personal.phonePlaceholder")}
            aria-invalid={errors.phone ? "true" : undefined}
          />
          <FieldError errors={[errors.phone]} />
        </Field>
      </div>
    </div>
  );
}
