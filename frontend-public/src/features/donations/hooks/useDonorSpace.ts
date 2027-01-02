import { useEffect, useMemo, useState } from 'react'

import {
  listActiveObjectTypes,
  listMyFinancialDonations,
  listMyNaturalDonations,
} from '@/features/donations/api.ts'
import type {
  FinancialDonation,
  NaturalDonationWithItems,
  ObjectType,
} from '@/features/donations/types.ts'
import { fetchPublicCampaigns } from '@/features/campaigns/api.ts'
import type { Campaign } from '@/features/campaigns/types.ts'
import { useAuth } from '@/features/auth/useAuth.ts'

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Une erreur est survenue. Veuillez réessayer.'
}

export type HistoryFilter = 'all' | 'financial' | 'inkind'

export function useDonorSpace() {
  const { isAuthenticated, isLoading } = useAuth()
  const [financialDonations, setFinancialDonations] = useState<FinancialDonation[]>([])
  const [naturalDonations, setNaturalDonations] = useState<NaturalDonationWithItems[]>([])
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [objectTypes, setObjectTypes] = useState<ObjectType[]>([])
  const [catalogError, setCatalogError] = useState<string | null>(null)
  const [campaignsLoading, setCampaignsLoading] = useState(true)
  const [objectTypesLoading, setObjectTypesLoading] = useState(true)
  const [financialLoading, setFinancialLoading] = useState(true)
  const [naturalLoading, setNaturalLoading] = useState(true)
  const [financialError, setFinancialError] = useState<string | null>(null)
  const [naturalError, setNaturalError] = useState<string | null>(null)
  const [financialRetry, setFinancialRetry] = useState(0)
  const [naturalRetry, setNaturalRetry] = useState(0)
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('all')

  useEffect(() => {
    if (isLoading || !isAuthenticated) return
    let active = true
    listMyFinancialDonations()
      .then((result) => {
        if (active) setFinancialDonations(result)
      })
      .catch((error: unknown) => {
        if (active) setFinancialError(getErrorMessage(error))
      })
      .finally(() => {
        if (active) setFinancialLoading(false)
      })
    return () => {
      active = false
    }
  }, [financialRetry, isAuthenticated, isLoading])

  useEffect(() => {
    if (isLoading || !isAuthenticated) return
    let active = true
    listMyNaturalDonations()
      .then((result) => {
        if (active) setNaturalDonations(result)
      })
      .catch((error: unknown) => {
        if (active) setNaturalError(getErrorMessage(error))
      })
      .finally(() => {
        if (active) setNaturalLoading(false)
      })
    return () => {
      active = false
    }
  }, [isAuthenticated, isLoading, naturalRetry])

  useEffect(() => {
    if (isLoading || !isAuthenticated) return
    let active = true
    fetchPublicCampaigns()
      .then((result) => {
        if (active) setCampaigns(result)
      })
      .catch(() => {
        if (active) {
          setCatalogError((current) =>
            current
              ? `${current} Les noms des campagnes ne sont pas disponibles.`
              : 'Les noms des campagnes ne sont pas disponibles pour le moment.',
          )
        }
      })
      .finally(() => {
        if (active) setCampaignsLoading(false)
      })
    listActiveObjectTypes()
      .then((result) => {
        if (active) setObjectTypes(result)
      })
      .catch(() => {
        if (active) {
          setCatalogError((current) =>
            current
              ? `${current} Certains types d’objet historiques peuvent ne pas être affichés.`
              : 'Certains types d’objet historiques peuvent ne pas être affichés.',
          )
        }
      })
      .finally(() => {
        if (active) setObjectTypesLoading(false)
      })
    return () => {
      active = false
    }
  }, [isAuthenticated, isLoading])

  const campaignNames = useMemo(
    () => new Map(campaigns.map((campaign) => [campaign.id_campaign, campaign.title])),
    [campaigns],
  )
  const objectTypeNames = useMemo(
    () =>
      new Map(objectTypes.map((objectType) => [objectType.id_object, objectType.name])),
    [objectTypes],
  )
  const confirmedFinancialTotal = financialDonations
    .filter((donation) => donation.status === 'Success')
    .reduce((total, donation) => total + Number(donation.amount), 0)
  const historyEntries = useMemo(
    () =>
      [
        ...financialDonations.map((donation) => ({
          kind: 'financial' as const,
          createdAt: donation.created_at,
          donation,
        })),
        ...naturalDonations.map((donation) => ({
          kind: 'inkind' as const,
          createdAt: donation.created_at,
          donation,
        })),
      ].sort(
        (left, right) =>
          new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
      ),
    [financialDonations, naturalDonations],
  )
  const visibleHistoryEntries = historyEntries.filter(
    (entry) =>
      historyFilter === 'all' ||
      (historyFilter === 'financial' && entry.kind === 'financial') ||
      (historyFilter === 'inkind' && entry.kind === 'inkind'),
  )

  function retryFinancial() {
    setFinancialLoading(true)
    setFinancialError(null)
    setFinancialRetry((retry) => retry + 1)
  }

  function retryNatural() {
    setNaturalLoading(true)
    setNaturalError(null)
    setNaturalRetry((retry) => retry + 1)
  }

  return {
    isAuthenticated,
    isLoading,
    financialDonations,
    naturalDonations,
    campaignNames,
    objectTypeNames,
    catalogError,
    campaignsLoading,
    objectTypesLoading,
    financialLoading,
    naturalLoading,
    financialError,
    naturalError,
    historyFilter,
    setHistoryFilter,
    historyEntries,
    visibleHistoryEntries,
    confirmedFinancialTotal,
    retryFinancial,
    retryNatural,
  }
}
