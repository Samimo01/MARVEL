import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress-bar";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Campaign } from "@/features/campaigns/types";

type Gauge = {
  goal: number | null;
  collected: number;
  percentage: number;
};
type Donation = {
  id_don_f: string;
  amount: number;
  status: string;
  created_at: string;
  is_anonymous: boolean;
};

export default function CampaignDetailDialog({
  open,
  onOpenChange,
  campaign,
  gauge,
  donations,
  loading,
  error,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaign: Campaign | null;
  gauge: Gauge | null;
  donations: Donation[];
  loading: boolean;
  error: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{campaign?.title ?? "Détail de la campagne"}</DialogTitle>
          <DialogDescription>{campaign?.description ?? "Informations de suivi."}</DialogDescription>
        </DialogHeader>
        {loading && <p className="text-sm text-gray-500">Chargement…</p>}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {campaign && !loading && (
          <div className="space-y-5">
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <p><span className="text-gray-500">Statut :</span> {campaign.status}</p>
              <p><span className="text-gray-500">Objectif :</span> {gauge?.goal ? `${Number(gauge.goal).toLocaleString("fr-FR")} DA` : "—"}</p>
              <p><span className="text-gray-500">Collecté :</span> {gauge ? `${Number(gauge.collected).toLocaleString("fr-FR")} DA` : "—"}</p>
              <p><span className="text-gray-500">Progression :</span> {gauge ? `${gauge.percentage.toFixed(1)} %` : "—"}</p>
              {gauge && (
                <Progress
                  aria-label="Progression de la campagne"
                  className="w-full sm:col-span-2"
                  value={Math.min(Math.max(gauge.percentage, 0), 100)}
                />
              )}
              {campaign.closure_reason && (
                <p className="sm:col-span-2"><span className="text-gray-500">Motif de clôture :</span> {campaign.closure_reason}</p>
              )}
            </div>
            <div>
              <h3 className="mb-3 font-medium">Dons associés</h3>
              {donations.length === 0 ? (
                <p className="text-sm text-gray-500">Aucun don associé.</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table className="w-full min-w-[480px]">
                    <TableHeader>
                      <TableRow className="hover:bg-transparent dark:hover:bg-transparent">
                        <TableCell isHeader scope="col">Montant</TableCell>
                        <TableCell isHeader scope="col">Statut</TableCell>
                        <TableCell isHeader scope="col">Date</TableCell>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {donations.map((donation) => (
                        <TableRow key={donation.id_don_f}>
                          <TableCell>{Number(donation.amount).toLocaleString("fr-FR")} DA</TableCell>
                          <TableCell>{donation.status}</TableCell>
                          <TableCell>{new Date(donation.created_at).toLocaleDateString("fr-FR")}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
