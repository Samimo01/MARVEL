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
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { changePasswordSchema } from "./schema";
import type { ChangePasswordFormData, ChangePasswordModalProps } from "./types";

export default function ChangePasswordModal({
  isOpen,
  onOpenChange,
  onSubmitSuccess,
}: ChangePasswordModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
    mode: "onTouched",
  });
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setSubmitError("");
      reset({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    }
  }, [isOpen, reset]);

  const onSubmit = async (data: ChangePasswordFormData) => {
    setSubmitError("");
    try {
      await onSubmitSuccess(data);
      onOpenChange(false);
    } catch (caught) {
      setSubmitError(
        caught instanceof Error
          ? caught.message
          : "Impossible de modifier le mot de passe.",
      );
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-2rem)] rounded-3xl p-6 sm:max-w-146 sm:p-10">
        <DialogHeader className="gap-2 pe-14 text-start">
          <DialogTitle className="text-xl font-semibold text-gray-800 sm:text-2xl dark:text-white/90">
            Modifier le mot de passe
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-500 dark:text-gray-400">
            Utilisez un mot de passe solide pour protéger votre compte.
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
            <FieldLabel>Mot de passe actuel</FieldLabel>
            <Input
              type="password"
              {...register("currentPassword")}
              placeholder="Saisir le mot de passe actuel"
              aria-invalid={errors.currentPassword ? "true" : undefined}
            />
            <FieldError errors={[errors.currentPassword]} />
          </Field>

          <Field data-invalid={Boolean(errors.newPassword)} className="gap-1.5">
            <FieldLabel>Nouveau mot de passe</FieldLabel>
            <Input
              type="password"
              {...register("newPassword")}
              placeholder="Saisir le nouveau mot de passe"
              aria-invalid={errors.newPassword ? "true" : undefined}
            />
            <FieldError errors={[errors.newPassword]} />
          </Field>

          <Field
            data-invalid={Boolean(errors.confirmPassword)}
            className="gap-1.5"
          >
            <FieldLabel>Confirmer le mot de passe</FieldLabel>
            <Input
              type="password"
              {...register("confirmPassword")}
              placeholder="Confirmer le nouveau mot de passe"
              aria-invalid={errors.confirmPassword ? "true" : undefined}
            />
            <FieldError errors={[errors.confirmPassword]} />
          </Field>
          {submitError && (
            <p role="alert" className="text-sm text-red-600">
              {submitError}
            </p>
          )}

          <DialogFooter className="mx-0 mb-0 gap-3 p-0 pt-2 sm:justify-end">
            <DialogClose
              render={
                <Button variant="outline" type="button">
                  Fermer
                </Button>
              }
            />
            <Button type="submit" disabled={isSubmitting}>
              Enregistrer
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
