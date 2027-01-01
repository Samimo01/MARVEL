import { useState } from "react";
import { PageHeading } from "@/components/shared/feature-page";
import { useToast } from "@/components/shared/toast-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { openSupportingDocument } from "@/features/requests/api";
import RequestReasonDialog from "@/features/requests/components/request-reason-dialog";
import RequestTable from "@/features/requests/components/request-table";
import { requestId, useRequests } from "@/features/requests/hooks/use-requests";
import type {
  ProcessingRequestListItem,
  RequestStatus,
} from "@/features/requests/types";
import { useLocale, useTranslations } from "@/i18n";

export default function RequestsPage() {
  const t = useTranslations("requests");
  const locale = useLocale();
  const requestStatuses: { value: RequestStatus; key: string }[] = [
    { value: "Submissive", key: "submitted" },
    { value: "In_progress", key: "inProgress" },
    { value: "Incomplete", key: "incomplete" },
    { value: "Accept", key: "accepted" },
    { value: "Refuse", key: "refused" },
  ];
  const statusLabel = (statusValue: string) => {
    const key: Record<string, string> = {
      Submissive: "submitted",
      In_progress: "inProgress",
      Incomplete: "incomplete",
      Accept: "accepted",
      Refuse: "refused",
    };
    return key[statusValue] ? t(`statuses.${key[statusValue]}`) : statusValue;
  };
  const typeLabel = (type: string | null | undefined) => {
    const key: Record<string, string> = {
      individual: "individual",
      association: "association",
      collective: "collective",
      volunteer: "volunteer",
      help: "help",
    };
    const translationKey = type ? key[type.toLowerCase()] : undefined;
    return type
      ? translationKey
        ? t(`types.${translationKey}`)
        : type
      : t("types.help");
  };
  const {
    items,
    total,
    page,
    pageSize,
    loading,
    error,
    reload,
    requestType,
    setRequestType,
    status,
    setStatus,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    setPage,
    detail,
    detailLoading,
    detailError,
    actionLoading,
    openDetail,
    review,
    approve,
    reject,
    requestComplement,
  } = useRequests();
  const { showToast } = useToast();
  const [detailOpen, setDetailOpen] = useState(false);
  const [reasonOpen, setReasonOpen] = useState(false);
  const [reasonAction, setReasonAction] = useState<"reject" | "complement">(
    "reject",
  );
  const [selected, setSelected] = useState<ProcessingRequestListItem | null>(
    null,
  );

  const run = (action: () => Promise<unknown>, successMessage: string) => {
    void action()
      .then(() => showToast({ type: "success", message: successMessage }))
      .catch((caught) =>
        showToast({
          type: "error",
          message:
            caught instanceof Error ? caught.message : t("feedback.unexpected"),
        }),
      );
  };

  const showDetail = (row: ProcessingRequestListItem) => {
    setDetailOpen(true);
    void openDetail(requestId(row));
  };

  const beginReasonAction = (
    row: ProcessingRequestListItem,
    action: "reject" | "complement",
  ) => {
    setSelected(row);
    setReasonAction(action);
    setReasonOpen(true);
  };

  const submitReason = async (reason: string) => {
    if (!selected) return;
    const id = requestId(selected);
    if (reasonAction === "reject") {
      await reject(id, reason);
    } else {
      await requestComplement(id, reason);
    }
  };

  const openDocument = (requestIdValue: string, documentId: string) => {
    void openSupportingDocument(requestIdValue, documentId).catch((caught) =>
      showToast({
        type: "error",
        message:
          caught instanceof Error
            ? caught.message
            : t("feedback.documentOpenError"),
      }),
    );
  };

  const detailRequestId = detail ? requestId(detail) : "";

  return (
    <div>
      <PageHeading
        title={t("heading.title")}
        description={t("heading.description")}
      />
      {error && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {error}{" "}
          <button
            type="button"
            className="font-medium underline"
            onClick={() => void reload()}
          >
            {t("feedback.retry")}
          </button>
        </p>
      )}
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <select
          value={requestType}
          onChange={(event) =>
            setRequestType(
              event.target.value as
                "all" | "individual" | "association" | "volunteer",
            )
          }
          className="h-11 rounded-[10px] border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          aria-label={t("filters.type")}
        >
          <option value="all">{t("filters.allTypes")}</option>
          <option value="individual">{t("types.individual")}</option>
          <option value="association">{t("types.association")}</option>
          <option value="volunteer">{t("types.volunteer")}</option>
        </select>
        <select
          value={status}
          onChange={(event) =>
            setStatus(event.target.value as RequestStatus | "all")
          }
          className="h-11 rounded-[10px] border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          aria-label={t("filters.status")}
        >
          <option value="all">{t("filters.allStatuses")}</option>
          {requestStatuses.map((item) => (
            <option key={item.value} value={item.value}>
              {t(`statuses.${item.key}`)}
            </option>
          ))}
        </select>
        <Input
          type="date"
          value={dateFrom}
          onChange={(event) => setDateFrom(event.target.value)}
          aria-label={t("filters.dateFrom")}
          title={t("filters.dateFrom")}
        />
        <Input
          type="date"
          value={dateTo}
          onChange={(event) => setDateTo(event.target.value)}
          aria-label={t("filters.dateTo")}
          title={t("filters.dateTo")}
        />
      </div>
      <RequestTable
        rows={items}
        loading={loading}
        actionLoading={actionLoading}
        onDetail={showDetail}
        onReview={(row) =>
          run(() => review(requestId(row)), t("feedback.reviewSuccess"))
        }
        onApprove={(row) => {
          if (window.confirm(t("confirm.approve"))) {
            run(() => approve(requestId(row)), t("feedback.approveSuccess"));
          }
        }}
        onReject={(row) => beginReasonAction(row, "reject")}
        onComplement={(row) => beginReasonAction(row, "complement")}
      />
      <div className="mt-4 flex items-center justify-between text-sm text-gray-500">
        <span>
          {t("pagination.range", {
            from: total === 0 ? 0 : (page - 1) * pageSize + 1,
            to: Math.min(page * pageSize, total),
            total,
          })}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || loading}
            onClick={() => setPage(page - 1)}
          >
            {t("pagination.previous")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page * pageSize >= total || loading}
            onClick={() => setPage(page + 1)}
          >
            {t("pagination.next")}
          </Button>
        </div>
      </div>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("detail.title")}</DialogTitle>
            <DialogDescription>{t("detail.description")}</DialogDescription>
          </DialogHeader>
          {detailLoading && <p role="status">{t("feedback.loading")}</p>}
          {detailError && (
            <p role="alert" className="text-sm text-red-600">
              {detailError}
            </p>
          )}
          {detail && !detailLoading && (
            <div className="space-y-4">
              <div className="grid gap-2 rounded-lg border p-4 text-sm sm:grid-cols-2">
                <p>
                  <strong>{t("detail.type")} :</strong>{" "}
                  {detail.request_type === "volunteer"
                    ? t("types.volunteer")
                    : typeLabel(detail.request.help_request_type)}
                </p>
                <p>
                  <strong>{t("detail.status")} :</strong>{" "}
                  {statusLabel(detail.request.status)}
                </p>
                <p>
                  <strong>{t("detail.requester")} :</strong>{" "}
                  {detail.request.id_user_request ?? "—"}
                </p>
                <p>
                  <strong>{t("detail.submittedAt")} :</strong>{" "}
                  {new Date(detail.request.request_at).toLocaleString(locale)}
                </p>
                {detail.request.status !== "Refuse" && (
                  <>
                    <p>
                      <strong>{t("detail.repliedAt")} :</strong>{" "}
                      {detail.request.reply_at
                        ? new Date(detail.request.reply_at).toLocaleString(
                            locale,
                          )
                        : "—"}
                    </p>
                    <p>
                      <strong>{t("detail.reason")} :</strong>{" "}
                      {detail.request.reason ?? "—"}
                    </p>
                  </>
                )}
                {detail.request_type === "volunteer" ? (
                  <>
                    <p>
                      <strong>{t("detail.availability")} :</strong>{" "}
                      {detail.request.availability ?? "—"}
                    </p>
                    <p>
                      <strong>{t("detail.skills")} :</strong>{" "}
                      {detail.request.skills.join(", ") || "—"}
                    </p>
                    <p className="sm:col-span-2">
                      <strong>{t("detail.motivations")} :</strong>{" "}
                      {detail.request.motivations ?? "—"}
                    </p>
                  </>
                ) : (
                  <>
                    <p>
                      <strong>{t("detail.need")} :</strong>{" "}
                      {detail.request.nature_need ?? "—"}
                    </p>
                    <p>
                      <strong>{t("detail.address")} :</strong>{" "}
                      {detail.request.address ?? "—"}
                    </p>
                    {detail.request.help_request_type === "individual" && (
                      <>
                        <p>
                          <strong>{t("detail.people")} :</strong>{" "}
                          {detail.request.number_of_people ?? "—"}
                        </p>
                        <p>
                          <strong>{t("detail.household")} :</strong>{" "}
                          {detail.request.household_composition ?? "—"}
                        </p>
                        <p>
                          <strong>{t("detail.employment")} :</strong>{" "}
                          {detail.request.employment_status ?? "—"}
                        </p>
                        <p>
                          <strong>{t("detail.income")} :</strong>{" "}
                          {detail.request.income ?? "—"}
                        </p>
                      </>
                    )}
                    {detail.request.help_request_type === "association" && (
                      <>
                        <p>
                          <strong>{t("detail.association")} :</strong>{" "}
                          {detail.request.denomination ?? "—"}
                        </p>
                        <p>
                          <strong>{t("detail.registrationNumber")} :</strong>{" "}
                          {detail.request.registration_number ?? "—"}
                        </p>
                        <p>
                          <strong>{t("detail.representative")} :</strong>{" "}
                          {detail.request.representative_name ?? "—"}
                        </p>
                        <p>
                          <strong>{t("detail.representativeRole")} :</strong>{" "}
                          {detail.request.representative_role ?? "—"}
                        </p>
                        <p>
                          <strong>{t("detail.publicSupport")} :</strong>{" "}
                          {detail.request.public_support ?? "—"}
                        </p>
                      </>
                    )}
                  </>
                )}
              </div>
              {detail.request.status === "Refuse" && (
                <section className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30">
                  <h3 className="font-semibold text-red-800 dark:text-red-200">
                    {t("detail.refusalInformation")}
                  </h3>
                  <div className="grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <p className="font-medium text-gray-700 dark:text-gray-300">
                        {t("detail.repliedAt")}
                      </p>
                      <p>
                        {detail.request.reply_at
                          ? new Date(detail.request.reply_at).toLocaleString(
                              locale,
                            )
                          : "—"}
                      </p>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="font-medium text-gray-700 dark:text-gray-300">
                        {t("detail.reason")}
                      </p>
                      <p className="whitespace-pre-wrap">
                        {detail.request.reason ?? "—"}
                      </p>
                    </div>
                  </div>
                </section>
              )}
              <div>
                <h3 className="mb-2 font-medium">{t("detail.documents")}</h3>
                {detail.documents.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    {t("detail.noDocuments")}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {detail.documents.map((document) => (
                      <li
                        key={document.id_supp_doc}
                        className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm"
                      >
                        <span>
                          {document.title ?? t("detail.documentFallback")}
                        </span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            openDocument(detailRequestId, document.id_supp_doc)
                          }
                        >
                          {t("detail.openDocument")}
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <RequestReasonDialog
        open={reasonOpen}
        onOpenChange={setReasonOpen}
        decision={reasonAction}
        pending={actionLoading}
        onSubmit={submitReason}
      />
    </div>
  );
}
