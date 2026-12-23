import { formatAmount } from '@/lib/format.ts'

describe('formatAmount', () => {
  it('uses the requested Da currency label', () => {
    const formattedAmount = formatAmount('1500')

    expect(formattedAmount).toMatch(/1[ \u00a0\u202f]500,00 Da/)
    expect(formattedAmount).not.toContain('DZD')
  })
})
