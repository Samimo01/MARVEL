import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "@/app/auth/session-context";
import { ROLE } from "@/app/auth/permissions";
import {
  cancelDistribution,
  confirmDistribution,
  createDistribution,
  getDistribution,
  listDistributions,
  stockOutDistribution,
  updateDistribution,
} from "@/features/distributions/api";
import { listStockItems } from "@/features/stock/api";
import {
  getBeneficiary,
  listBeneficiaries,
} from "@/features/beneficiaries/api";
import type {
  Distribution,
  DistributionCreatePayload,
  DistributionListItem,
  DistributionUpdatePayload,
} from "@/features/distributions/types";
import type { StockItem } from "@/features/stock/types";
import type { BeneficiaryFile } from "@/features/beneficiaries/types";
import { useTranslations } from "@/i18n";

export function useDistributions() {
  const t = useTranslations("distributions");
  const { roles } = useSession();
  const [status, setStatus] = useState("all");
  const [data, setData] = useState<DistributionListItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stocks, setStocks] = useState<StockItem[]>([]);
  const [beneficiaries, setBeneficiaries] = useState<BeneficiaryFile[]>([]);
  const [additionalBeneficiaryNames, setAdditionalBeneficiaryNames] = useState<
    Record<string, string>
  >({});
  const requestedBeneficiaryIds = useRef(new Set<string>());
  const [detail, setDetail] = useState<Distribution | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(
        await listDistributions({
          status: status === "all" ? undefined : status,
        }),
      );
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : t("feedback.listLoadError"),
      );
    } finally {
      setLoading(false);
    }
  }, [status, t]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    Promise.all([
      listStockItems(),
      listBeneficiaries({ status: "activated", page: 1, page_size: 100 }),
    ])
      .then(([stockRows, beneficiaryResponse]) => {
        setStocks(stockRows);
        setBeneficiaries(beneficiaryResponse.items);
      })
      .catch((caught) =>
        setError(
          caught instanceof Error
            ? caught.message
            : t("feedback.optionsLoadError"),
        ),
      );
  }, [t]);

  useEffect(() => {
    if (!data || data.length === 0) {
      return;
    }

    const listedBeneficiaryIds = new Set(
      beneficiaries.map((beneficiary) => beneficiary.id_ben_file),
    );
    const missingBeneficiaryIds = [
      ...new Set(data.map((distribution) => distribution.id_ben_file)),
    ].filter(
      (id) =>
        !listedBeneficiaryIds.has(id) &&
        !requestedBeneficiaryIds.current.has(id),
    );

    if (missingBeneficiaryIds.length === 0) {
      return;
    }

    missingBeneficiaryIds.forEach((id) =>
      requestedBeneficiaryIds.current.add(id),
    );
    void Promise.allSettled(
      missingBeneficiaryIds.map(async (id) => {
        const beneficiary = await getBeneficiary(id);
        return {
          id,
          name: `${beneficiary.beneficiary.firstname} ${beneficiary.beneficiary.lastname}`.trim(),
        };
      }),
    ).then((results) => {
      const names: Record<string, string> = {};
      let hasErrors = false;

      results.forEach((result, index) => {
        if (result.status === "fulfilled") {
          names[result.value.id] = result.value.name;
          return;
        }

        requestedBeneficiaryIds.current.delete(missingBeneficiaryIds[index]);
        hasErrors = true;
      });

      if (Object.keys(names).length > 0) {
        setAdditionalBeneficiaryNames((current) => ({ ...current, ...names }));
      }
      if (hasErrors) {
        setError(t("feedback.beneficiaryNamesLoadError"));
      }
    });
  }, [data, beneficiaries, t]);

  const openDetail = async (id: string) => {
    setDetailLoading(true);
    setDetailError("");
    setDetail(null);
    try {
      const nextDetail = await getDistribution(id);
      setDetail(nextDetail);
      return nextDetail;
    } catch (caught) {
      setDetailError(
        caught instanceof Error
          ? caught.message
          : t("feedback.detailLoadError"),
      );
      return null;
    } finally {
      setDetailLoading(false);
    }
  };

  const runMutation = async (mutation: () => Promise<unknown>) => {
    await mutation();
    await reload();
  };

  const canManage = useMemo(
    () =>
      roles.includes(ROLE.stock) ||
      roles.includes(ROLE.collection) ||
      roles.includes(ROLE.administrator),
    [roles],
  );
  const canPerformStockActions =
    roles.includes(ROLE.stock) || roles.includes(ROLE.administrator);

  return {
    data: data ?? [],
    loading,
    error,
    reload,
    status,
    setStatus,
    statuses: ["Planned", "Exited", "Delivered_confirmed", "Canceled"],
    stocks,
    beneficiaries,
    beneficiaryNames: additionalBeneficiaryNames,
    detail,
    detailLoading,
    detailError,
    openDetail,
    canManage,
    canPerformStockActions,
    create: (payload: DistributionCreatePayload) =>
      runMutation(() => createDistribution(payload)),
    update: (id: string, payload: DistributionUpdatePayload) =>
      runMutation(() => updateDistribution(id, payload)),
    stockOut: (id: string) => runMutation(() => stockOutDistribution(id)),
    confirm: (id: string) => runMutation(() => confirmDistribution(id)),
    cancel: (id: string) => runMutation(() => cancelDistribution(id)),
  };
}
