import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TableActions } from "@/components/shared/table-actions";
import { CheckCircleIcon, XIcon } from "@/icons";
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
                  <Table className="w-full min-w-[560px]">
                    <TableHeader>
                      <TableRow className="hover:bg-transparent dark:hover:bg-transparent">
                        <TableCell isHeader scope="col">Bénévole</TableCell>
                        <TableCell isHeader scope="col">Date d’inscription</TableCell>
                        <TableCell isHeader scope="col">État</TableCell>
                        <TableCell isHeader scope="col">Validation</TableCell>
                        <TableCell isHeader scope="col">Action</TableCell>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {signIns.map((signIn) => (
                        <TableRow key={signIn.id_user}>
                          <TableCell className="font-mono text-xs">{signIn.id_user}</TableCell>
                          <TableCell>{new Date(signIn.application_date).toLocaleString("fr-FR")}</TableCell>
                          <TableCell>{signIn.is_canceled ? "Annulée" : "Active"}</TableCell>
                          <TableCell>{signIn.is_canceled ? "—" : signIn.is_validated ? "Validée" : "En attente"}</TableCell>
                          <TableCell>
                            {!signIn.is_canceled && (
                              <TableActions
                                actions={[
                                  {
                                    label: signIn.is_validated
                                      ? "Retirer la validation"
                                      : "Valider",
                                    icon: signIn.is_validated
                                      ? <XIcon />
                                      : <CheckCircleIcon />,
                                    variant: signIn.is_validated
                                      ? "warning"
                                      : "positive",
                                    disabled: pendingUserId === signIn.id_user,
                                    onClick: () =>
                                      onValidationChange(
                                        signIn.id_user,
                                        !signIn.is_validated,
                                      ),
                                  },
                                ]}
                              />
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
