"use client";

import { Card } from "@/components/ui/card";
import { cn } from "@/utils";
import { useToast } from "@/components/shared/toast-provider";
import DangerItem from "./danger-item";
import { defaultDangerActions } from "./data";
import type { DangerZoneProps } from "./types";
import { useTranslations } from "@/i18n";

export default function DangerZone({
  title,
  items = defaultDangerActions,
  className,
  onLogout,
  onDelete,
}: DangerZoneProps) {
  const t = useTranslations("profile");
  const { showToast } = useToast();
  const actionTranslations: Record<
    string,
    { title: string; description: string; buttonText: string }
  > = {
    "logout-all": {
      title: t("danger.logoutAllTitle"),
      description: t("danger.logoutAllDescription"),
      buttonText: t("danger.logoutAllAction"),
    },
    "delete-account": {
      title: t("danger.deleteAccountTitle"),
      description: t("danger.deleteAccountDescription"),
      buttonText: t("danger.deleteAccountAction"),
    },
  };

  const handleAction = (id: string, customOnClick?: () => void) => {
    if (customOnClick) {
      customOnClick();
      return;
    }
    if (id === "logout-all") {
      if (onLogout) {
        onLogout();
      } else {
        showToast({
          type: "error",
          message: t("feedback.logoutAllUnavailable"),
        });
      }
    } else if (id === "delete-account") {
      if (onDelete) {
        onDelete();
      } else {
        showToast({
          type: "error",
          message: t("feedback.deleteAccountUnavailable"),
        });
      }
    }
  };

  return (
    <Card
      className={cn(
        "rounded-2xl border border-gray-200 bg-white p-5 lg:p-6 dark:border-gray-700 dark:bg-white/3",
        className,
      )}
    >
      <h4 className="text-lg font-semibold text-gray-800 dark:text-white/90">
        {title ?? t("danger.title")}
      </h4>

      <div className="mt-1">
        {items.map((item, index) => (
          <DangerItem
            key={item.id}
            title={actionTranslations[item.id]?.title ?? item.title ?? ""}
            description={
              actionTranslations[item.id]?.description ??
              item.description ??
              ""
            }
            buttonText={
              actionTranslations[item.id]?.buttonText ?? item.buttonText ?? ""
            }
            icon={item.icon}
            variant={item.variant}
            hasDivider={index < items.length - 1}
            onAction={() => handleAction(item.id, item.onClick)}
          />
        ))}
      </div>
    </Card>
  );
}

export { DangerZone };
