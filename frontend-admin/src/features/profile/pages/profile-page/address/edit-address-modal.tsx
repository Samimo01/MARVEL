"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useMemo } from "react";
import { useTranslations } from "@/i18n";
import { createAddressSchema, type AddressFormData } from "./schema";
import type { EditAddressModalProps } from "./types";

export default function EditAddressModal({
  isOpen,
  onOpenChange,
  initialData,
  onSave,
}: EditAddressModalProps) {
  const t = useTranslations("profile");
  const schema = useMemo(() => createAddressSchema(t), [t]);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddressFormData>({
    resolver: zodResolver(schema),
    defaultValues: initialData,
    mode: "onTouched",
  });

  useEffect(() => {
    if (isOpen) {
      reset(initialData);
    }
  }, [isOpen, initialData, reset]);

  const onSubmit = (data: AddressFormData) => {
    onSave(data);
    onOpenChange(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-2rem)] rounded-3xl p-6 sm:max-w-146 sm:p-10">
        <DialogHeader className="gap-2 pe-14 text-start">
          <DialogTitle className="text-2xl font-semibold text-gray-800 dark:text-white/90">
            {t("address.editTitle")}
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-500 dark:text-gray-400">
            {t("address.editDescription")}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-6"
          noValidate
        >
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6">
            <Field data-invalid={Boolean(errors.country)} className="gap-1.5">
              <FieldLabel>{t("address.country")}</FieldLabel>
              <Input
                {...register("country")}
                placeholder={t("address.country")}
                aria-invalid={errors.country ? "true" : undefined}
              />
              <FieldError errors={[errors.country]} />
            </Field>

            <Field data-invalid={Boolean(errors.cityState)} className="gap-1.5">
              <FieldLabel>{t("address.cityState")}</FieldLabel>
              <Input
                {...register("cityState")}
                placeholder={t("address.cityState")}
                aria-invalid={errors.cityState ? "true" : undefined}
              />
              <FieldError errors={[errors.cityState]} />
            </Field>

            <Field
              data-invalid={Boolean(errors.postalCode)}
              className="gap-1.5"
            >
              <FieldLabel>{t("address.postalCode")}</FieldLabel>
              <Input
                {...register("postalCode")}
                placeholder={t("address.postalCode")}
                aria-invalid={errors.postalCode ? "true" : undefined}
              />
              <FieldError errors={[errors.postalCode]} />
            </Field>

            <Field data-invalid={Boolean(errors.taxId)} className="gap-1.5">
              <FieldLabel>{t("address.taxId")}</FieldLabel>
              <Input
                {...register("taxId")}
                placeholder={t("address.taxId")}
                aria-invalid={errors.taxId ? "true" : undefined}
              />
              <FieldError errors={[errors.taxId]} />
            </Field>
          </div>

          <DialogFooter className="mx-0 mb-0 gap-3 p-0 pt-2 sm:justify-end">
            <DialogClose
              render={
                <Button variant="outline" type="button">
                  {t("actions.close")}
                </Button>
              }
            />
            <Button type="submit" disabled={isSubmitting}>
              {t("actions.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
