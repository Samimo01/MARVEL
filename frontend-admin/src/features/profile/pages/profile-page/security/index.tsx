"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
// import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/shared/toast-provider";
import { PencilIcon } from "@/icons";
import { cn } from "@/utils";
import { useState } from "react";
import { ApiError } from "@/app/api-client";
import { changeCurrentPassword } from "@/features/profile/api";
import ChangePasswordModal from "./change-password-modal";
// import { defaultSecuritySettings } from "./data";
import SecurityItem from "./security-item";
import type { ChangePasswordFormData, SecurityProps } from "./types";
import { useTranslations } from "@/i18n";

export default function SecuritySection({
  // initialSettings = defaultSecuritySettings,
  className,
  onPasswordChange,
  // onTwoFactorChange,
}: SecurityProps) {
  const t = useTranslations("profile");
  const { showToast } = useToast();
  const [isModalOpen, setIsModalOpen] = useState(false);

  // const [twoFactorEnabled, setTwoFactorEnabled] = useState(
  //   initialSettings.twoFactorEnabled,
  // );

  // const handleTwoFactorChange = (checked: boolean) => {
  //   setTwoFactorEnabled(checked);
  //   onTwoFactorChange?.(checked);
  // };

  const handlePasswordSubmit = async (data: ChangePasswordFormData) => {
    try {
      await changeCurrentPassword({
        current_password: data.currentPassword,
        new_password: data.newPassword,
        confirm_new_password: data.confirmPassword,
      });
      onPasswordChange?.(data);
      showToast({
        type: "success",
        message: t("feedback.passwordUpdated"),
      });
    } catch (caught) {
      if (caught instanceof ApiError) {
        const detail =
          caught.detail && typeof caught.detail === "object" && "detail" in caught.detail
            ? (caught.detail as { detail: unknown }).detail
            : caught.message;
        throw new Error(String(detail), { cause: caught });
      }
      throw new Error(t("feedback.passwordUpdateError"), { cause: caught });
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
          {t("security.title")}
        </h4>

        <div className="mt-1">
          <SecurityItem
            title={t("security.password")}
            description={t("security.passwordDescription")}
            hasDivider
            action={
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(true)}
                className="gap-2"
              >
                <PencilIcon className="size-5" />
                <span>{t("actions.edit")}</span>
              </Button>
            }
          />

          {/* <SecurityItem
            title={t("security.twoFactor")}
            description={t("security.twoFactorUnavailable")}
            action={
              <Switch
                size="sm"
                checked={twoFactorEnabled}
                onCheckedChange={handleTwoFactorChange}
                aria-label={t("security.toggleTwoFactor")}
                disabled
              />
            }
          /> */}
        </div>
      </Card>

      <ChangePasswordModal
        isOpen={isModalOpen}
        onOpenChange={setIsModalOpen}
        onSubmitSuccess={handlePasswordSubmit}
      />
    </>
  );
}
