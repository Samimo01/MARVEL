import { useState } from "react";
import { PageHeading } from "@/components/shared/feature-page";
import { Button } from "@/components/ui/button";
import { useMissions } from "@/features/missions/hooks/use-missions";
import MissionTable from "@/features/missions/components/mission-table";
import MissionDialog from "@/features/missions/components/mission-dialog";
import MissionDetailDialog from "@/features/missions/components/mission-detail-dialog";
import type {
  Mission,
  MissionPayload,
  MissionSignIn,
} from "@/features/missions/types";

export default function MissionsPage() {
  const {
    rows,
    loading,
    error,
    publish,
    complete,
    cancel,
    reload,
    create,
    update,
    remove,
    getDetail,
    getSignIns,
    setSignInValidation,
  } = useMissions();
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingMission, setEditingMission] = useState<Mission | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [detailMission, setDetailMission] = useState<Mission | null>(null);
  const [signIns, setSignIns] = useState<MissionSignIn[]>([]);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);

  const run = async (action: () => Promise<void>, successMessage: string) => {
    setActionError("");
    setMessage("");
    try {
      await action();
      setMessage(successMessage);
    } catch (caught) {
      setActionError(
        caught instanceof Error ? caught.message : "L’opération a échoué.",
      );
    }
  };

  const openDetail = async (id: string) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError("");
    setDetailMission(null);
    setSignIns([]);
    try {
      const [mission, registrations] = await Promise.all([
        getDetail(id),
        getSignIns(id),
      ]);
      setDetailMission(mission);
      setSignIns(registrations);
    } catch (caught) {
      setDetailError(
        caught instanceof Error
          ? caught.message
          : "Impossible de charger la mission et ses inscriptions.",
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const saveMission = async (
    id: string | null,
    payload: MissionPayload,
  ) => {
    if (id) {
      await update(id, payload);
      setMessage("Mission mise à jour.");
    } else {
      await create(payload);
      setMessage("Mission créée en brouillon.");
    }
    setActionError("");
  };

  const changeSignInValidation = async (
    userId: string,
    isValidated: boolean,
  ) => {
    if (!detailMission) return;
    setPendingUserId(userId);
    setDetailError("");
    try {
      const registrations = await setSignInValidation(
        detailMission.id_mission,
        userId,
        isValidated,
      );
      const updatedMission = await getDetail(detailMission.id_mission);
      setSignIns(registrations);
      setDetailMission(updatedMission);
      setMessage(
        isValidated
          ? "Inscription validée."
          : "Validation de l’inscription retirée.",
      );
    } catch (caught) {
      setDetailError(
        caught instanceof Error ? caught.message : "Impossible de modifier l’inscription.",
      );
    } finally {
      setPendingUserId(null);
    }
  };

  return (
    <div>
      <PageHeading
        title="Missions"
        description="Créez et gérez les missions, leurs transitions et les inscriptions bénévoles."
        action={
          <Button
            onClick={() => {
              setEditingMission(null);
              setFormOpen(true);
            }}
          >
            Nouvelle mission
          </Button>
        }
      />
      {message && <p role="status" className="mb-4 text-sm text-brand-600">{message}</p>}
      {actionError && <p role="alert" className="mb-4 text-sm text-red-600">{actionError}</p>}
      {error && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {error} <button type="button" onClick={() => void reload()}>Réessayer</button>
        </p>
      )}
      <MissionTable
        rows={rows}
        loading={loading}
        onPublish={(id) => void run(() => publish(id), "Mission publiée.")}
        onComplete={(id) => {
          if (window.confirm("Marquer cette mission comme terminée ?")) {
            void run(() => complete(id), "Mission terminée.");
          }
        }}
        onCancel={(id) => {
          if (window.confirm("Annuler cette mission ?")) {
            void run(() => cancel(id), "Mission annulée.");
          }
        }}
        onDetail={(id) => void openDetail(id)}
        onEdit={(mission) => {
          setEditingMission(mission);
          setFormOpen(true);
        }}
        onDelete={(id) => {
          if (window.confirm("Supprimer cette mission en brouillon ?")) {
            void run(() => remove(id), "Mission supprimée.");
          }
        }}
      />
      <MissionDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        mission={editingMission}
        onSave={saveMission}
      />
      <MissionDetailDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        mission={detailMission}
        signIns={signIns}
        loading={detailLoading}
        error={detailError}
        pendingUserId={pendingUserId}
        onValidationChange={(userId, isValidated) =>
          void changeSignInValidation(userId, isValidated)
        }
      />
    </div>
  );
}
