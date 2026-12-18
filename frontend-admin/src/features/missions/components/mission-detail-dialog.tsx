import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type {
  Mission,
  MissionSignIn,
} from "@/features/missions/types";

export default function MissionDetailDialog({
  open,
  onOpenChange,
  mission,
  signIns,
  loading,
  error,
  pendingUserId,
  onValidationChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mission: Mission | null;
  signIns: MissionSignIn[];
  loading: boolean;
  error: string;
  pendingUserId: string | null;
  onValidationChange: (userId: string, isValidated: boolean) => void;
}) {
  const activeSignIns = signIns.filter((signIn) => !signIn.is_canceled);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-[calc(100%-1rem)] max-w-[calc(100%-1rem)] overflow-y-auto sm:w-full sm:max-w-6xl">
        <DialogHeader>
          <DialogTitle>{mission?.title ?? "Détail de la mission"}</DialogTitle>
          <DialogDescription>
            Informations de mission et inscriptions bénévoles.
          </DialogDescription>
        </DialogHeader>
        {loading && <p role="status">Chargement…</p>}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {mission && !loading && (
          <div className="space-y-6">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-gray-500">Statut</dt>
                <dd>{mission.status}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Places restantes</dt>
                <dd>{mission.remaining_seats ?? "Non limité"}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Lieu</dt>
                <dd>{mission.place ?? "À confirmer"}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Début</dt>
                <dd>{mission.start_at ? new Date(mission.start_at).toLocaleString("fr-FR") : "À planifier"}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Fin</dt>
                <dd>{mission.finish_at ? new Date(mission.finish_at).toLocaleString("fr-FR") : "—"}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Compétences</dt>
                <dd>{mission.required_skills.length ? mission.required_skills.join(", ") : "Aucune compétence spécifiée"}</dd>
              </div>
            </dl>

            <section>
              <h3 className="mb-3 font-semibold">
                Inscriptions ({activeSignIns.length})
              </h3>
              {signIns.length === 0 ? (
                <p className="text-sm text-gray-500">Aucune inscription pour cette mission.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-sm">
                    <thead>
                      <tr className="border-y border-gray-100 text-start text-gray-500 dark:border-gray-800">
                        <th className="px-3 py-2 text-start">Bénévole</th>
                        <th className="px-3 py-2 text-start">Date d’inscription</th>
                        <th className="px-3 py-2 text-start">État</th>
                        <th className="px-3 py-2 text-start">Validation</th>
                        <th className="px-3 py-2 text-start">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {signIns.map((signIn) => (
                        <tr key={signIn.id_user} className="border-b border-gray-100 dark:border-gray-800">
                          <td className="px-3 py-3 font-mono text-xs">{signIn.id_user}</td>
                          <td className="px-3 py-3">{new Date(signIn.application_date).toLocaleString("fr-FR")}</td>
                          <td className="px-3 py-3">{signIn.is_canceled ? "Annulée" : "Active"}</td>
                          <td className="px-3 py-3">{signIn.is_canceled ? "—" : signIn.is_validated ? "Validée" : "En attente"}</td>
                          <td className="px-3 py-3">
                            {!signIn.is_canceled && (
                              <Button
                                type="button"
                                size="xs"
                                variant={signIn.is_validated ? "outline" : "default"}
                                disabled={pendingUserId === signIn.id_user}
                                onClick={() => onValidationChange(signIn.id_user, !signIn.is_validated)}
                              >
                                {signIn.is_validated ? "Retirer la validation" : "Valider"}
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
