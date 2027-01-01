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
import { useLocale, useTranslations } from "@/i18n";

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
  const t = useTranslations("missions");
  const locale = useLocale();
  const activeSignIns = signIns.filter((signIn) => !signIn.is_canceled);
  const statusKeys: Record<string, string> = {
    draft: "draft",
    publish: "published",
    published: "published",
    complete: "completed",
    completed: "completed",
    finished: "completed",
    canceled: "canceled",
    cancelled: "canceled",
  };
  const translateStatus = (status: string) => {
    const key = statusKeys[status.toLowerCase()];
    return key ? t(`statuses.${key}`) : status;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-[calc(100%-1rem)] max-w-[calc(100%-1rem)] overflow-y-auto sm:w-full sm:max-w-6xl">
        <DialogHeader>
          <DialogTitle>{mission?.title ?? t("detail.defaultTitle")}</DialogTitle>
          <DialogDescription>
            {t("detail.description")}
          </DialogDescription>
        </DialogHeader>
        {loading && <p role="status">{t("feedback.loading")}</p>}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {mission && !loading && (
          <div className="space-y-6">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-gray-500">{t("detail.status")}</dt>
                <dd>{translateStatus(mission.status)}</dd>
              </div>
              <div>
                <dt className="text-gray-500">{t("detail.remainingSeats")}</dt>
                <dd>{mission.remaining_seats ?? t("detail.unlimited")}</dd>
              </div>
              <div>
                <dt className="text-gray-500">{t("detail.place")}</dt>
                <dd>{mission.place ?? t("detail.placeToConfirm")}</dd>
              </div>
              <div>
                <dt className="text-gray-500">{t("detail.start")}</dt>
                <dd>{mission.start_at ? new Date(mission.start_at).toLocaleString(locale) : t("detail.toPlan")}</dd>
              </div>
              <div>
                <dt className="text-gray-500">{t("detail.finish")}</dt>
                <dd>{mission.finish_at ? new Date(mission.finish_at).toLocaleString(locale) : "—"}</dd>
              </div>
              <div>
                <dt className="text-gray-500">{t("detail.skills")}</dt>
                <dd>{mission.required_skills.length ? mission.required_skills.join(", ") : t("detail.noSkills")}</dd>
              </div>
            </dl>

            <section>
              <h3 className="mb-3 font-semibold">
                {t("detail.signInsTitle", { count: activeSignIns.length })}
              </h3>
              {signIns.length === 0 ? (
                <p className="text-sm text-gray-500">{t("detail.emptySignIns")}</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table className="w-full min-w-[560px]">
                    <TableHeader>
                      <TableRow className="hover:bg-transparent dark:hover:bg-transparent">
                        <TableCell isHeader scope="col">{t("detail.columns.volunteer")}</TableCell>
                        <TableCell isHeader scope="col">{t("detail.columns.appliedAt")}</TableCell>
                        <TableCell isHeader scope="col">{t("detail.columns.state")}</TableCell>
                        <TableCell isHeader scope="col">{t("detail.columns.validation")}</TableCell>
                        <TableCell isHeader scope="col">{t("detail.columns.action")}</TableCell>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {signIns.map((signIn) => (
                        <TableRow key={signIn.id_user}>
                          <TableCell className="font-mono text-xs">{signIn.id_user}</TableCell>
                          <TableCell>{new Date(signIn.application_date).toLocaleString(locale)}</TableCell>
                          <TableCell>{signIn.is_canceled ? t("detail.signInStates.canceled") : t("detail.signInStates.active")}</TableCell>
                          <TableCell>{signIn.is_canceled ? "—" : signIn.is_validated ? t("detail.signInStates.validated") : t("detail.signInStates.pending")}</TableCell>
                          <TableCell>
                            {!signIn.is_canceled && (
                              <TableActions
                                actions={[
                                  {
                                    label: signIn.is_validated
                                      ? t("actions.removeValidation")
                                      : t("actions.validateSignIn"),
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
