import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { NaturalDonationDetail, ItemReceptionPayload } from "@/features/natural-donations/types";
import { useToast } from "@/components/shared/toast-provider";
import { useEffect, useState } from "react";
import { useTranslations } from "@/i18n";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  detail: NaturalDonationDetail | null;
  loading: boolean;
  error: string;
  onPlan: (plannedAt: string, address: string) => Promise<void>;
  onReception: (itemId: string, payload: ItemReceptionPayload) => Promise<void>;
};

export default function NaturalDonationDialog({
  open,
  onOpenChange,
  detail,
  loading,
  error,
  onPlan,
  onReception,
}: Props) {
  const [plannedAt, setPlannedAt] = useState("");
  const [address, setAddress] = useState("");
  const [pending, setPending] = useState(false);
  const { showToast } = useToast();
  const t = useTranslations("naturalDonations");

  const statusKeys: Record<string, string> = {
    declare: "declared",
    collection_planned: "collectionPlanned",
    valid: "validated",
    refuse: "refused",
    in_stock: "inStock",
  };
  const modeKeys: Record<string, string> = {
    deposit: "deposit",
    collect: "collect",
    drop_off: "dropOff",
  };

  useEffect(() => {
    setAddress(detail?.collection_address ?? "");
  }, [detail]);

  const runAction = async (
    action: () => Promise<void>,
    successMessage: string,
  ) => {
    setPending(true);
    try {
      await action();
      showToast({ type: "success", message: successMessage });
    } catch (caught) {
      showToast({
        type: "error",
        message:
          caught instanceof Error
            ? caught.message
            : t("feedback.operationFailed"),
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("detail.title")}</DialogTitle>
          <DialogDescription>
            {t("detail.description")}
          </DialogDescription>
        </DialogHeader>

        {loading && (
          <p className="text-sm text-gray-500">{t("feedback.loading")}</p>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        {detail && (
          <div className="space-y-5">
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <p>
                <span className="text-gray-500">{t("detail.status")}:</span>{" "}
                {statusKeys[detail.status.toLowerCase()]
                  ? t(`statuses.${statusKeys[detail.status.toLowerCase()]}`)
                  : detail.status}
              </p>
              <p>
                <span className="text-gray-500">{t("detail.recoveryMode")}:</span>{" "}
                {detail.recovery_mode
                  ? modeKeys[detail.recovery_mode.toLowerCase()]
                    ? t(`recoveryModes.${modeKeys[detail.recovery_mode.toLowerCase()]}`)
                    : detail.recovery_mode
                  : "—"}
              </p>
              <p className="sm:col-span-2">
                <span className="text-gray-500">{t("detail.address")}:</span>{" "}
                {detail.collection_address ?? "—"}
              </p>
            </div>

            {detail.status === "valid" && detail.recovery_mode === "Collect" && (
              <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                <h3 className="mb-3 font-medium">{t("detail.planCollection")}</h3>
                <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
                  <Input
                    type="datetime-local"
                    value={plannedAt}
                    onChange={(event) => setPlannedAt(event.target.value)}
                  />
                  <Input
                    value={address}
                    onChange={(event) => setAddress(event.target.value)}
                    placeholder={t("detail.collectionAddress")}
                  />
                </div>
                <Button
                  className="mt-3"
                  disabled={pending || !plannedAt || !address.trim()}
                  onClick={() =>
                    void runAction(
                      async () => {
                        await onPlan(
                          new Date(plannedAt).toISOString(),
                          address.trim(),
                        );
                        onOpenChange(false);
                      },
                      t("feedback.collectionPlanned"),
                    )
                  }
                >
                  {t("actions.plan")}
                </Button>
              </div>
            )}

            <div className="space-y-3">
              <h3 className="font-medium">{t("detail.items")}</h3>
              {detail.items.map((item) => (
                <ItemReception
                  key={item.id_nat}
                  item={item}
                  pending={pending}
                  onSave={(payload) =>
                    runAction(
                      () => onReception(item.id_nat, payload),
                      t("feedback.receptionSaved"),
                    )
                  }
                />
              ))}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ItemReception({
  item,
  pending,
  onSave,
}: {
  item: NonNullable<NaturalDonationDetail["items"]>[number];
  pending: boolean;
  onSave: (payload: ItemReceptionPayload) => Promise<void>;
}) {
  const t = useTranslations("naturalDonations");
  const [quantity, setQuantity] = useState(
    item.received_quantity?.toString() ?? item.declared_quantity?.toString() ?? "0",
  );
  const [state, setState] = useState(item.received_state ?? "");
  const [compliant, setCompliant] = useState(item.is_compliant ?? true);
  const [reason, setReason] = useState(item.non_compliant_reason ?? "");

  return (
    <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
      <p className="mb-3 text-sm">
        <span className="font-medium">
          {item.description ?? t("detail.item")}
        </span>
        <span className="text-gray-500">
          {" "}
          — {t("detail.declaredQuantity")}: {item.declared_quantity ?? "—"}
        </span>
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          type="number"
          min="0"
          step="0.01"
          value={quantity}
          onChange={(event) => setQuantity(event.target.value)}
          aria-label={t("detail.receivedQuantity")}
        />
        <select
          className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs transition-colors outline-none placeholder:text-gray-400 focus-visible:border-brand-300 focus-visible:ring-3 focus-visible:ring-brand-500/10 dark:border-gray-700 dark:text-white/90 dark:placeholder:text-white/30 dark:focus-visible:border-brand-800"
          value={state}
          onChange={(event) => setState(event.target.value)}
          aria-label={t("detail.receivedState")}
        >
          <option value="">{t("detail.selectState")}</option>
          <option value="New">{t("states.new")}</option>
          <option value="Very_Good">{t("states.veryGood")}</option>
          <option value="Good">{t("states.good")}</option>
          <option value="Fair">{t("states.fair")}</option>
          <option value="Damaged">{t("states.damaged")}</option>
          <option value="Unusable">{t("states.unusable")}</option>
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={compliant}
            onChange={(event) => setCompliant(event.target.checked)}
          />
          {t("detail.compliant")}
        </label>
        {!compliant && (
          <Input
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={t("detail.noncomplianceReason")}
          />
        )}
      </div>
      <Button
        variant="outline"
        size="sm"
        className="mt-3"
        disabled={pending || !state.trim()}
        onClick={() =>
          void onSave({
            received_quantity: Number(quantity),
            received_state: state,
            is_compliant: compliant,
            non_compliant_reason: compliant ? null : reason.trim() || null,
          })
        }
      >
        {t("detail.saveReception")}
      </Button>
    </div>
  );
}
