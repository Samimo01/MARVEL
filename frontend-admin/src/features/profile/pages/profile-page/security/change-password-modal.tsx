"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/shared/toast-provider";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { useTranslations } from "@/i18n";
import { createChangePasswordSchema } from "./schema";
import type { ChangePasswordFormData, ChangePasswordModalProps } from "./types";

export default function ChangePasswordModal({
  isOpen,
  onOpenChange,
  onSubmitSuccess,
}: ChangePasswordModalProps) {
  const t = useTranslations("profile");
  const schema = useMemo(() => createChangePasswordSchema(t), [t]);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
    mode: "onTouched",
  });
  const { showToast } = useToast();

  useEffect(() => {
    if (isOpen) {
      reset({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    }
  }, [isOpen, reset]);

  const onSubmit = async (data: ChangePasswordFormData) => {
    try {
      await onSubmitSuccess(data);
      onOpenChange(false);
    } catch (caught) {
      showToast({
        type: "error",
        message:
          caught instanceof Error
            ? caught.message
            : "Impossible de modifier le mot de passe.",
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-2rem)] rounded-3xl p-6 sm:max-w-146 sm:p-10">
        <DialogHeader className="gap-2 pe-14 text-start">
          <DialogTitle className="text-xl font-semibold text-gray-800 sm:text-2xl dark:text-white/90">
            {t("password.title")}
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-500 dark:text-gray-400">
            {t("password.description")}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-5"
          noValidate
        >
          <Field
            data-invalid={Boolean(errors.currentPassword)}
            className="gap-1.5"
          >
            <FieldLabel>{t("password.current")}</FieldLabel>
            <Input
              type="password"
              {...register("currentPassword")}
              placeholder={t("password.currentPlaceholder")}
              aria-invalid={errors.currentPassword ? "true" : undefined}
            />
            <FieldError errors={[errors.currentPassword]} />
          </Field>

          <Field data-invalid={Boolean(errors.newPassword)} className="gap-1.5">
            <FieldLabel>{t("password.new")}</FieldLabel>
            <Input
              type="password"
              {...register("newPassword")}
              placeholder={t("password.newPlaceholder")}
              aria-invalid={errors.newPassword ? "true" : undefined}
            />
            <FieldError errors={[errors.newPassword]} />
          </Field>

          <Field
            data-invalid={Boolean(errors.confirmPassword)}
            className="gap-1.5"
          >
            <FieldLabel>{t("password.confirm")}</FieldLabel>
            <Input
              type="password"
              {...register("confirmPassword")}
              placeholder={t("password.confirmPlaceholder")}
              aria-invalid={errors.confirmPassword ? "true" : undefined}
            />
            <FieldError errors={[errors.confirmPassword]} />
          </Field>
          <DialogFooter className="mx-0 mb-0 gap-3 p-0 pt-2 sm:justify-end">
            <DialogClose
              render={
                <Button variant="outline" type="button">
                  {t("actions.close")}
                </Button>
              }
            />
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? t("actions.saving") : t("actions.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
