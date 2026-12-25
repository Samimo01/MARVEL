"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useMutableSession } from "@/app/auth/session-context";
import { updateCurrentProfile } from "@/features/profile/api";
import { ApiError } from "@/app/api-client";
import { PencilIcon } from "@/icons";
import { cn } from "@/utils";
import { useState } from "react";
import EditPersonalInfoDialog from "./edit-dialog";
import InfoField from "./info-field";
import type { PersonalInfo, PersonalInfoCardProps } from "./types";

export default function PersonalInformationSection({
  className,
}: PersonalInfoCardProps) {
  const { session, updateSession } = useMutableSession();
  const profileData: PersonalInfo = {
    fullName: `${session.user.firstname} ${session.user.lastname}`.trim(),
    role: session.roles.join(", "),
    location: "",
    firstName: session.user.firstname,
    lastName: session.user.lastname,
    email: session.user.email,
    phone: session.user.tel ?? "",
  };
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const saveProfile = async (data: PersonalInfo) => {
    setError("");
    setSuccess("");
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
      setSuccess("Informations personnelles mises à jour.");
      setIsDialogOpen(false);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? String(caught.detail && typeof caught.detail === "object" && "detail" in caught.detail
              ? (caught.detail as { detail: unknown }).detail
              : caught.message)
          : "Impossible de mettre à jour le profil.",
      );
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
            Informations personnelles
          </h2>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsDialogOpen(true)}
            className="h-9 gap-2 px-3.5"
          >
            <PencilIcon className="size-4.5" />
            <span>Modifier</span>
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
            <InfoField label="Prénom" value={profileData.firstName} />
            <InfoField label="Adresse e-mail" value={profileData.email} />
          </div>

          <div className="flex flex-col gap-6">
            <InfoField label="Nom" value={profileData.lastName} />
            <InfoField label="Téléphone" value={profileData.phone} />
          </div>
        </div>
        {(error || success) && (
          <p
            role={error ? "alert" : "status"}
            className={`mt-4 text-sm ${error ? "text-red-600" : "text-green-600"}`}
          >
            {error || success}
          </p>
        )}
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
