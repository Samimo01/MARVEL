import { useState, type FormEvent } from "react";
import { DataLoadError } from "@/components/shared/data-load-error";
import { PageHeading } from "@/components/shared/feature-page";
import { PageMeta } from "@/components/shared/page-meta";
import { useToast } from "@/components/shared/toast-provider";
import { useFinancialDonations } from "@/features/financial-donations/hooks/use-financial-donations";
import DonationTable from "@/features/financial-donations/components/donation-table";
import DonationDetailDialog from "@/features/financial-donations/components/donation-detail-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/app/api-client";
import type { FinancialDonation } from "@/features/financial-donations/types";
import { useTranslations } from "@/i18n";

export default function FinancialDonationsPage() {
  const t = useTranslations("financialDonations");
  const {
    rows,
    campaigns,
    campaignsLoading,
    campaignsError,
    reloadCampaigns,
    loading,
    error,
    openReceipt,
    reload,
    setFilters,
    getDetail,
    getPaymentStatus,
  } =
    useFinancialDonations();

  const { showToast } = useToast();
  const [campaignId, setCampaignId] = useState("");
  const [status, setStatus] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [donation, setDonation] = useState<FinancialDonation | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<{
    status: string;
    reference_payment: string | null;
    paid_at: string | null;
  } | null>(null);

  const handleReceipt = async (id: string) => {
    try {
      await openReceipt(id);
      showToast({
        type: "success",
        message: t("feedback.receiptOpened"),
      });
    } catch (caught) {
      showToast({
        type: "error",
        message:
          caught instanceof Error
            ? caught.message
            : t("feedback.receiptError"),
      });
    }
  };

  const openDetail = async (id: string) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError("");
    setDonation(null);
    setPaymentStatus(null);
    
    try {
      const [donationDetail, payment] = await Promise.all([
        getDetail(id),
        getPaymentStatus(id),
      ]);
      setDonation(donationDetail);
      setPaymentStatus(payment);
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 403) {
        setDetailError(t("feedback.detailForbidden"));
      } else if (caught instanceof ApiError && caught.status === 404) {
        setDetailError(t("feedback.detailNotFound"));
      } else {
        setDetailError(
          caught instanceof Error
            ? caught.message
            : t("feedback.detailLoadError"),
        );
      }
    } finally {
      setDetailLoading(false);
    }
  };

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFilters({
      limit: 50,
      offset: 0,
      status: status || undefined,
      id_campaign: campaignId.trim() || undefined,
      start_date: startDate ? new Date(startDate).toISOString() : undefined,
      end_date: endDate ? new Date(endDate).toISOString() : undefined,
    });
  };

  return (
    <div>
      <PageMeta
        title={t("meta.title")}
        description={t("meta.description")}
      />
      <PageHeading
        title={t("heading.title")}
        description={t("heading.description")}
      />

      <form
        onSubmit={applyFilters}
        className="mb-5 grid gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5 dark:border-gray-800 dark:bg-white/3"
      >
        <label className="text-sm">
          {t("filters.status")}
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="mt-1.5 h-11 w-full rounded-[10px] border border-gray-300 bg-white px-3 dark:border-gray-700 dark:bg-gray-900"
          >
            <option value="">{t("filters.allStatuses")}</option>
            <option value="Pending">{t("statuses.pending")}</option>
            <option value="Success">{t("statuses.success")}</option>
            <option value="Failure">{t("statuses.failure")}</option>
          </select>
        </label>
        <label className="text-sm">
          {t("filters.campaign")}
          <select
            value={campaignId}
            onChange={(event) => setCampaignId(event.target.value)}
            disabled={campaignsLoading}
            className="mt-1.5 h-11 w-full rounded-[10px] border border-gray-300 bg-white px-3 dark:border-gray-700 dark:bg-gray-900"
          >
            <option value="">
              {campaignsLoading
                ? t("filters.loadingCampaigns")
                : t("filters.allCampaigns")}
            </option>
            {campaigns.map((campaign) => (
              <option key={campaign.id_campaign} value={campaign.id_campaign}>
                {campaign.title}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          {t("filters.startDate")}
          <Input
            className="mt-1.5"
            type="datetime-local"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
          />
        </label>
        <label className="text-sm">
          {t("filters.endDate")}
          <Input
            className="mt-1.5"
            type="datetime-local"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
          />
        </label>
        <div className="flex items-end gap-2">
          <Button type="submit">{t("filters.apply")}</Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setCampaignId("");
              setStatus("");
              setStartDate("");
              setEndDate("");
              setFilters({ limit: 50, offset: 0 });
            }}
          >
            {t("filters.reset")}
          </Button>
        </div>
      </form>

      {error && (
        <DataLoadError
          message={error}
          retryLabel={t("feedback.retry")}
          onRetry={reload}
          isRetrying={loading}
        />
      )}
      {campaignsError && (
        <DataLoadError
          message={`${t("feedback.campaignsLoadError")}: ${campaignsError}`}
          retryLabel={t("feedback.retry")}
          onRetry={reloadCampaigns}
          isRetrying={campaignsLoading}
        />
      )}

      <DonationTable
        rows={rows}
        campaigns={campaigns}
        loading={loading}
        onReceipt={(id) => void handleReceipt(id)}
        onDetail={(id) => void openDetail(id)}
      />

      <DonationDetailDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        donation={donation}
        paymentStatus={paymentStatus}
        loading={detailLoading}
        error={detailError}
      />
    </div>
  );
}
