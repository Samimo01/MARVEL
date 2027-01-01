import { useState } from "react";
import { PageHeading } from "@/components/shared/feature-page";
import { PageMeta } from "@/components/shared/page-meta";
import { useToast } from "@/components/shared/toast-provider";
import { Button } from "@/components/ui/button";
import { useMissions } from "@/features/missions/hooks/use-missions";
import { useMissionFormOptions } from "@/features/missions/hooks/use-mission-form-options";
import MissionTable from "@/features/missions/components/mission-table";
import MissionDialog from "@/features/missions/components/mission-dialog";
import MissionDetailDialog from "@/features/missions/components/mission-detail-dialog";
import type {
  Mission,
  MissionPayload,
  MissionSignIn,
} from "@/features/missions/types";
import { useTranslations } from "@/i18n";

export default function MissionsPage() {
  const t = useTranslations("missions");
  const {
    events,
    eventsError,
    eventsLoading,
    reloadEvents,
    collects,
    collectsError,
    collectsLoading,
    reloadCollects,
  } = useMissionFormOptions();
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
  const { showToast } = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [editingMission, setEditingMission] = useState<Mission | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [detailMission, setDetailMission] = useState<Mission | null>(null);
  const [signIns, setSignIns] = useState<MissionSignIn[]>([]);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);

  const run = async (action: () => Promise<void>, successMessage: string) => {
    try {
      await action();
      showToast({ type: "success", message: successMessage });
    } catch (caught) {
      showToast({
        type: "error",
        message:
          caught instanceof Error
            ? caught.message
            : t("feedback.unexpected"),
      });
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
          : t("feedback.detailLoadError"),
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
      showToast({ type: "success", message: t("feedback.updateSuccess") });
    } else {
      await create(payload);
      showToast({ type: "success", message: t("feedback.createSuccess") });
    }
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
      showToast({
        type: "success",
        message: isValidated
          ? t("feedback.signInValidated")
          : t("feedback.signInValidationRemoved"),
      });
    } catch (caught) {
      showToast({
        type: "error",
        message:
          caught instanceof Error
            ? caught.message
            : t("feedback.signInUpdateError"),
      });
    } finally {
      setPendingUserId(null);
    }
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
        action={
          <Button
            onClick={() => {
              setEditingMission(null);
              setFormOpen(true);
            }}
          >
            {t("actions.create")}
          </Button>
        }
      />
      {error && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {error} <button type="button" onClick={() => void reload()}>{t("feedback.retry")}</button>
        </p>
      )}
      {eventsError && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {t("feedback.eventsLoadError")}: {eventsError}{" "}
          <button type="button" onClick={() => void reloadEvents()}>
            {t("feedback.retry")}
          </button>
        </p>
      )}
      {collectsError && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {t("feedback.collectsLoadError")}: {collectsError}{" "}
          <button type="button" onClick={() => void reloadCollects()}>
            {t("feedback.retry")}
          </button>
        </p>
      )}
      <MissionTable
        rows={rows}
        loading={loading}
        onPublish={(id) =>
          void run(() => publish(id), t("feedback.publishSuccess"))
        }
        onComplete={(id) => {
          if (window.confirm(t("confirm.complete"))) {
            void run(() => complete(id), t("feedback.completeSuccess"));
          }
        }}
        onCancel={(id) => {
          if (window.confirm(t("confirm.cancel"))) {
            void run(() => cancel(id), t("feedback.cancelSuccess"));
          }
        }}
        onDetail={(id) => void openDetail(id)}
        onEdit={(mission) => {
          setEditingMission(mission);
          setFormOpen(true);
        }}
        onDelete={(id) => {
          if (window.confirm(t("confirm.delete"))) {
            void run(() => remove(id), t("feedback.deleteSuccess"));
          }
        }}
      />
      <MissionDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        mission={editingMission}
        events={events}
        eventsLoading={eventsLoading}
        collects={collects}
        collectsLoading={collectsLoading}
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
