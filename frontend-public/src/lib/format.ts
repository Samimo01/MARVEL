/** Formate un montant en dinars algériens (ex. « 1 500,00 Da »). */
export function formatAmount(value: number | string): string {
  const amount = new Intl.NumberFormat('fr-DZ', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value))

  return `${amount} Da`
}
