import { StatusPill } from "@/components/shared/feature-page";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { BeneficiaryFileDetail } from "@/features/beneficiaries/types";
import { useLocale, useTranslations } from "@/i18n";

type BeneficiaryDetailDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  detail: BeneficiaryFileDetail | null;
  loading: boolean;
  error: string;
};

export default function BeneficiaryDetailDialog({
  open,
  onOpenChange,
  detail,
  loading,
  error,
}: BeneficiaryDetailDialogProps) {
  const t = useTranslations("beneficiaries");
  const tr = useTranslations("requests");
  const locale = useLocale();
  const requestStatusLabel = (status: string) => {
    const statusKeys: Record<string, string> = {
      submissive: "submitted",
      in_progress: "inProgress",
      incomplete: "incomplete",
      accept: "accepted",
      accepted: "accepted",
      approved: "accepted",
      refuse: "refused",
      refused: "refused",
    };
    const key = statusKeys[status.toLowerCase()];
    return key ? tr(`statuses.${key}`) : status;
  };
  const requestTypeLabel = (type: string | null) => {
    const typeKeys: Record<string, string> = {
      individual: "individual",
      association: "association",
      collective: "collective",
    };
    const key = type ? typeKeys[type.toLowerCase()] : undefined;
    return key ? tr(`types.${key}`) : (type ?? "—");
  };
  const distributionStatusLabel = (status: string) => {
    const statusKeys: Record<string, string> = {
      planned: "planned",
      exited: "stockExited",
      delivered: "delivered",
      delivered_confirmed: "delivered",
      canceled: "canceled",
      cancelled: "canceled",
    };
    const key = statusKeys[status.toLowerCase()];
    return key ? t(`detail.distributionStatuses.${key}`) : status;
  };
  const beneficiaryStatusKey = (status: string) =>
    status === "activated"
      ? "active"
      : status === "Suspended"
        ? "suspended"
        : "closed";
  const requestOriginLabels = detail
    ? [
        {
          label: t("detail.need"),
          value: detail.origin_request.nature_need ?? "—",
        },
        {
          label: t("detail.location"),
          value: detail.origin_request.address ?? "—",
        },
        {
          label: t("detail.requestStatus"),
          value: requestStatusLabel(detail.origin_request.status),
        },
        {
          label: t("detail.requestDate"),
          value: new Date(detail.origin_request.request_at).toLocaleDateString(
            locale,
          ),
        },
        {
          label: t("detail.responseDate"),
          value: detail.origin_request.reply_at
            ? new Date(detail.origin_request.reply_at).toLocaleDateString(
                locale,
              )
            : "—",
        },
        {
          label: t("detail.reason"),
          value: detail.origin_request.reason ?? "—",
        },
        {
          label: t("detail.requestType"),
          value: requestTypeLabel(detail.origin_request.help_request_type),
        },
        {
          label: t("detail.denomination"),
          value: detail.origin_request.denomination ?? "—",
        },
        {
          label: t("detail.registrationNumber"),
          value: detail.origin_request.registration_number ?? "—",
        },
        {
          label: t("detail.representative"),
          value: detail.origin_request.representative_name ?? "—",
        },
        {
          label: t("detail.representativeRole"),
          value: detail.origin_request.representative_role ?? "—",
        },
        {
          label: t("detail.publicSupport"),
          value: detail.origin_request.public_support ?? "—",
        },
        {
          label: t("detail.people"),
          value: detail.origin_request.number_of_people ?? "—",
        },
        {
          label: t("detail.household"),
          value: detail.origin_request.household_composition ?? "—",
        },
        {
          label: t("detail.employment"),
          value: detail.origin_request.employment_status ?? "—",
        },
        {
          label: t("detail.income"),
          value: detail.origin_request.income ?? "—",
        },
      ]
    : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("detail.title")}</DialogTitle>
          <DialogDescription>{t("detail.description")}</DialogDescription>
        </DialogHeader>

        {loading && <p role="status">{t("feedback.loading")}</p>}
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        {detail && !loading && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">
                  {detail?.beneficiary.firstname} {detail?.beneficiary.lastname}
                </p>
                <p className="text-sm text-gray-500">
                  {detail?.beneficiary.email}
                </p>
              </div>
              <StatusPill
                value={t(`statuses.${beneficiaryStatusKey(detail.status)}`)}
                colorValue={detail.status}
              />
            </div>

            <div className="grid gap-3 rounded-lg border p-4 text-sm sm:grid-cols-2">
              <p>
                <strong>{t("detail.phone")} :</strong>{" "}
                {detail.beneficiary.tel ?? "—"}
              </p>
              <p>
                <strong>{t("detail.fileCreatedAt")} :</strong>{" "}
                {new Date(detail.created_at).toLocaleDateString(locale)}
              </p>
            </div>

            <div>
              <h3 className="mb-2 font-medium">{t("detail.requestOrigin")}</h3>
              <div className="grid gap-3 rounded-lg border p-4 text-sm sm:grid-cols-2">
                {requestOriginLabels.map(({ label, value }) => (
                  <p key={label}>
                    <strong>{label} :</strong> {value}
                  </p>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-2 font-medium">
                {t("detail.distributionsReceived")}
              </h3>
              {detail?.distributions_received.length === 0 ? (
                <p className="text-sm text-gray-500">
                  {t("detail.noDistributions")}
                </p>
              ) : (
                <div className="divide-y rounded-lg border">
                  {detail?.distributions_received.map((distribution) => (
                    <div
                      key={distribution.id_distribution}
                      className="px-4 py-3 text-sm"
                    >
                      <div className="flex justify-between gap-3">
                        <span>
                          {distributionStatusLabel(distribution.status)}
                        </span>
                        <span className="text-gray-500">
                          {distribution.distribution_date
                            ? new Date(
                                distribution.distribution_date,
                              ).toLocaleDateString(locale)
                            : t("detail.dateUndefined")}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-gray-400">
                        {t("detail.distributionLines", {
                          count: distribution.lines.length,
                        })}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
