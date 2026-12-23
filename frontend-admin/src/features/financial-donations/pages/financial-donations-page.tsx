import { useState, type FormEvent } from "react";
import { PageHeading } from "@/components/shared/feature-page";
import { useFinancialDonations } from "@/features/financial-donations/hooks/use-financial-donations";
import DonationTable from "@/features/financial-donations/components/donation-table";
import DonationDetailDialog from "@/features/financial-donations/components/donation-detail-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { FinancialDonation } from "@/features/financial-donations/types";

export default function FinancialDonationsPage() {
  const {
    rows,
    loading,
    error,
    openReceipt,
    reload,
    setFilters,
    getDetail,
    getPaymentStatus,
  } =
    useFinancialDonations();

  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");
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
    setActionError("");
    setMessage("");

    try {
      await openReceipt(id);
      setMessage("Reçu PDF ouvert dans un nouvel onglet.");
    } catch (caught) {
      setActionError(
        caught instanceof Error
          ? caught.message
          : "Impossible d’afficher le reçu.",
      );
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
      setDetailError(
        caught instanceof Error
          ? caught.message
          : "Impossible de charger le détail du don.",
      );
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
      <PageHeading
        title="Dons financiers"
        description="Consultez les dons financiers et leur statut de paiement. La création et le paiement sont effectués depuis le site public."
      />

      <form
        onSubmit={applyFilters}
        className="mb-5 grid gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5 dark:border-gray-800 dark:bg-white/3"
      >
        <label className="text-sm">
          Statut
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="mt-1.5 h-11 w-full rounded-[10px] border border-gray-300 bg-white px-3 dark:border-gray-700 dark:bg-gray-900"
          >
            <option value="">Tous</option>
            <option value="Pending">En attente</option>
            <option value="Success">Réussi</option>
          </select>
        </label>
        <label className="text-sm">
          Identifiant campagne
          <Input
            className="mt-1.5"
            value={campaignId}
            onChange={(event) => setCampaignId(event.target.value)}
          />
        </label>
        <label className="text-sm">
          Depuis
          <Input
            className="mt-1.5"
            type="datetime-local"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
          />
        </label>
        <label className="text-sm">
          Jusqu'au
          <Input
            className="mt-1.5"
            type="datetime-local"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
          />
        </label>
        <div className="flex items-end gap-2">
          <Button type="submit">Filtrer</Button>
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
            Réinitialiser
          </Button>
        </div>
      </form>

      {message && (
        <p role="status" className="mb-4 text-sm text-brand-600">
          {message}
        </p>
      )}
      {actionError && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {actionError}
        </p>
      )}
      {error && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {error} <button onClick={reload}>Réessayer</button>
        </p>
      )}

      <DonationTable
        rows={rows}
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
