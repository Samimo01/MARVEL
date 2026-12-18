"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { PencilIcon } from "@/icons";
import { cn } from "@/utils";
import { useState } from "react";
import { ApiError } from "@/app/api-client";
import { changeCurrentPassword } from "@/features/profile/api";
import ChangePasswordModal from "./change-password-modal";
import { defaultSecuritySettings } from "./data";
import SecurityItem from "./security-item";
import type { ChangePasswordFormData, SecurityProps } from "./types";

export default function SecuritySection({
  initialSettings = defaultSecuritySettings,
  className,
  onPasswordChange,
  onTwoFactorChange,
}: SecurityProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(
    initialSettings.twoFactorEnabled,
  );
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  const handleTwoFactorChange = (checked: boolean) => {
    setTwoFactorEnabled(checked);
    onTwoFactorChange?.(checked);
  };

  const handlePasswordSubmit = async (data: ChangePasswordFormData) => {
    setPasswordError("");
    setPasswordSuccess("");
    try {
      await changeCurrentPassword({
        current_password: data.currentPassword,
        new_password: data.newPassword,
        confirm_new_password: data.confirmPassword,
      });
      onPasswordChange?.(data);
      setPasswordSuccess("Mot de passe modifié avec succès.");
    } catch (caught) {
      if (caught instanceof ApiError) {
        const detail =
          caught.detail && typeof caught.detail === "object" && "detail" in caught.detail
            ? (caught.detail as { detail: unknown }).detail
            : caught.message;
        throw new Error(String(detail), { cause: caught });
      }
      throw new Error("Impossible de modifier le mot de passe.", { cause: caught });
    }
  };

  return (
    <>
      <Card
        className={cn(
          "rounded-2xl border border-gray-200 bg-white p-5 lg:p-6 dark:border-gray-700 dark:bg-white/3",
          className,
        )}
      >
        <h4 className="text-lg font-semibold text-gray-800 dark:text-white/90">
          Sécurité
        </h4>

        <div className="mt-1">
          <SecurityItem
            title="Mot de passe"
            description="Modifier le mot de passe utilisé pour accéder au compte."
            hasDivider
            action={
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(true)}
                className="gap-2"
              >
                <PencilIcon className="size-5" />
                <span>Modifier</span>
              </Button>
            }
          />

          <SecurityItem
            title="Authentification à deux facteurs (2FA)"
            description="Fonctionnalité non activée par le backend."
            action={
              <Switch
                size="sm"
                checked={twoFactorEnabled}
                onCheckedChange={handleTwoFactorChange}
                aria-label="Toggle two-factor authentication"
                disabled
              />
            }
          />
        </div>
        {(passwordError || passwordSuccess) && (
          <p
            role={passwordError ? "alert" : "status"}
            className={`mt-4 text-sm ${passwordError ? "text-red-600" : "text-green-600"}`}
          >
            {passwordError || passwordSuccess}
          </p>
        )}
      </Card>

      <ChangePasswordModal
        isOpen={isModalOpen}
        onOpenChange={setIsModalOpen}
        onSubmitSuccess={handlePasswordSubmit}
      />
    </>
  );
}
