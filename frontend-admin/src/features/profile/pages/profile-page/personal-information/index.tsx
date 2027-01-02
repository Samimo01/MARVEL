"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useMutableSession } from "@/app/auth/session-context";
import { updateCurrentProfile } from "@/features/profile/api";
import { ApiError } from "@/app/api-client";
import { useToast } from "@/components/shared/toast-provider";
import { PencilIcon } from "@/icons";
import { cn } from "@/utils";
import { useState } from "react";
import { translateRoleName, useTranslations } from "@/i18n";
import EditPersonalInfoDialog from "./edit-dialog";
import InfoField from "./info-field";
import type { PersonalInfo, PersonalInfoCardProps } from "./types";

export default function PersonalInformationSection({
  className,
}: PersonalInfoCardProps) {
  const t = useTranslations("profile");
  const { session, updateSession } = useMutableSession();
  const { showToast } = useToast();
  const profileData: PersonalInfo = {
    fullName: `${session.user.firstname} ${session.user.lastname}`.trim(),
    role: session.roles.map((role) => translateRoleName(role, t)).join(", "),
    location: "",
    firstName: session.user.firstname,
    lastName: session.user.lastname,
    email: session.user.email,
    phone: session.user.tel ?? "",
  };
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const saveProfile = async (data: PersonalInfo) => {
    try {
      const updated = await updateCurrentProfile({
        firstname: data.firstName,
        lastname: data.lastName,
        email: data.email,
        tel: data.phone || null,
      });
      updateSession({
        ...session,
        user: {
          ...session.user,
          firstname: updated.firstname,
          lastname: updated.lastname,
          email: updated.email,
          tel: updated.tel,
        },
      });
      showToast({
        type: "success",
        message: t("feedback.personalInfoUpdated"),
      });
      setIsDialogOpen(false);
    } catch (caught) {
      showToast({
        type: "error",
        message:
          caught instanceof ApiError
            ? String(
                caught.detail &&
                  typeof caught.detail === "object" &&
                  "detail" in caught.detail
                  ? (caught.detail as { detail: unknown }).detail
                  : caught.message,
              )
            : t("feedback.profileUpdateError"),
      });
    }
  };

  return (
    <>
      <Card
        className={cn(
          "relative overflow-hidden border border-gray-200 p-5 sm:p-6 lg:p-7 dark:border-gray-700",
          className,
        )}
      >
        {/* Top Header Row: Title & Edit Button */}
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-gray-800 sm:text-lg dark:text-white/90">
            {t("personal.title")}
          </h2>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsDialogOpen(true)}
            className="h-9 gap-2 px-3.5"
          >
            <PencilIcon className="size-4.5" />
            <span>{t("actions.edit")}</span>
          </Button>
        </div>

        <div className="mt-4">
          <div className="flex flex-col gap-1">
            <h3 className="text-base font-semibold text-gray-800 sm:text-lg dark:text-white/90">
              {profileData.fullName}
            </h3>

            <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 sm:text-sm dark:text-gray-400">
              <span>{profileData.role}</span>
              <span className="inline-block h-3.5 w-px bg-gray-300 dark:bg-gray-700" />
              <span>{profileData.location}</span>
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="flex flex-col gap-6">
            <InfoField label={t("personal.firstName")} value={profileData.firstName} />
            <InfoField label={t("personal.email")} value={profileData.email} />
          </div>

          <div className="flex flex-col gap-6">
            <InfoField label={t("personal.lastName")} value={profileData.lastName} />
            <InfoField label={t("personal.phone")} value={profileData.phone} />
          </div>
        </div>
      </Card>

      {/* Edit Personal Information Dialog */}
      <EditPersonalInfoDialog
        isOpen={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        initialData={profileData}
        onSave={(data) => void saveProfile(data)}
      />
    </>
  );
}
