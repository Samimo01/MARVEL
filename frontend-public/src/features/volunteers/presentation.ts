import type { PublicMission } from '@/features/volunteers/types.ts'

export function getUpcomingMissions(
  missions: PublicMission[],
  limit?: number,
): PublicMission[] {
  const now = Date.now()
  const upcoming = missions
    .filter((mission) => {
      if (mission.status !== 'Published' || !mission.start_at) return false

      const startDate = new Date(mission.start_at).getTime()
      return Number.isFinite(startDate) && startDate >= now
    })
    .sort((a, b) => new Date(a.start_at!).getTime() - new Date(b.start_at!).getTime())

  return limit === undefined ? upcoming : upcoming.slice(0, limit)
}
