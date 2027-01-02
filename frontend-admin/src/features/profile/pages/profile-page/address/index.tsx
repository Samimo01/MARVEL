"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PencilIcon } from "@/icons";
import { useToast } from "@/components/shared/toast-provider";
import { useState } from "react";
import { useTranslations } from "@/i18n";
import AddressItem from "./address-item";
import { defaultAddressData } from "./data";
import EditAddressModal from "./edit-address-modal";
import type { AddressData } from "./types";

export default function AddressSection() {
  const t = useTranslations("profile");
  const { showToast } = useToast();
  const [address, setAddress] = useState<AddressData>(defaultAddressData);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleSave = (updatedData: AddressData) => {
    setAddress(updatedData);
    showToast({ type: "success", message: t("feedback.addressUpdated") });
  };

  return (
    <>
      <Card className="rounded-2xl border border-gray-200 p-5 lg:p-6 dark:border-gray-700">
        <div className="flex flex-col gap-6 sm:flex-row lg:items-start lg:justify-between">
          <div className="flex-1">
            <h4 className="mb-4 text-lg font-semibold text-gray-800 lg:mb-6 dark:text-white/90">
              {t("address.title")}
            </h4>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-7 2xl:gap-x-32">
              <AddressItem label={t("address.country")} value={address.country} />
              <AddressItem label={t("address.cityState")} value={address.cityState} />
              <AddressItem label={t("address.postalCode")} value={address.postalCode} />
              <AddressItem label={t("address.taxId")} value={address.taxId} />
            </div>
          </div>

          <div>
            <Button
              variant="outline"
              onClick={() => setIsModalOpen(true)}
              className="w-full lg:w-auto"
            >
              <PencilIcon className="size-5" />
              {t("actions.edit")}
            </Button>
          </div>
        </div>
      </Card>

      <EditAddressModal
        isOpen={isModalOpen}
        onOpenChange={setIsModalOpen}
        initialData={address}
        onSave={handleSave}
      />
    </>
  );
}
