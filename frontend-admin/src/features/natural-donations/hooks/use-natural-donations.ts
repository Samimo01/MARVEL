import { useAsyncResource } from "@/hooks/use-async-resource";
import { useSession } from "@/app/auth/session-context";
import { ROLE } from "@/app/auth/permissions";
import {
  listNaturalDonations,
  validateNaturalDonation,
  rejectNaturalDonation,
  stockInNaturalDonation,
  planNaturalCollection,
  getNaturalDonation,
  updateNaturalItemReception,
} from "@/features/natural-donations/api";

const loadNaturalDonations = () => listNaturalDonations();

export function useNaturalDonations() {
  const resource = useAsyncResource(loadNaturalDonations);
  const { roles } = useSession();
  const canManage = roles.includes(ROLE.administrator) || roles.includes(ROLE.collection);

  const rows = (resource.data ?? []).map((donation) => ({
    ...donation,
    canValidate: canManage && donation.status === "Declare",
    canReject: canManage && !["In_Stock", "Refuse"].includes(donation.status),
    canStockIn: canManage && ["valid", "Collection_Planned"].includes(donation.status),
    canPlan: canManage && donation.status === "valid" && donation.recovery_mode === "Collect",
  }));

  return {
    ...resource,
    rows,

    validate: async (id: string) => {
      await validateNaturalDonation(id);
      await resource.reload();
    },

    reject: async (id: string, reason: string) => {
      await rejectNaturalDonation(id, reason);
      await resource.reload();
    },

    stockIn: async (id: string) => {
      await stockInNaturalDonation(id);
      await resource.reload();
    },

    getDetail: getNaturalDonation,

    planCollection: async (
      id: string,
      plannedAt: string,
      collectionAddress: string,
    ) => {
      await planNaturalCollection(id, {
        planned_at: plannedAt,
        collection_address: collectionAddress,
      });
      await resource.reload();
    },

    updateReception: async (
      donationId: string,
      itemId: string,
      payload: Parameters<typeof updateNaturalItemReception>[2],
    ) => {
      await updateNaturalItemReception(donationId, itemId, payload);
      await resource.reload();
    },
  };
}