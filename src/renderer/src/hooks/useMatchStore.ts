import { useSyncExternalStore } from 'react'
import { matchStore, MatchWithMeta, MatchTag } from '../stores/matchStore'

// Hook to subscribe to match store
export function useMatches(): MatchWithMeta[] {
  return useSyncExternalStore(
    (callback) => matchStore.subscribe(callback),
    () => matchStore.getMatches()
  )
}

export function useMatch(gameId: number): MatchWithMeta | undefined {
  return useSyncExternalStore(
    (callback) => matchStore.subscribe(callback),
    () => matchStore.getMatch(gameId)
  )
}

export function useReviewedCount(): number {
  return useSyncExternalStore(
    (callback) => matchStore.subscribe(callback),
    () => matchStore.getReviewedCount()
  )
}

// Re-export store actions for convenience
export const matchActions = {
  setMatches: matchStore.setMatches.bind(matchStore),
  markReviewed: matchStore.markReviewed.bind(matchStore),
  setTags: matchStore.setTags.bind(matchStore),
  addTag: matchStore.addTag.bind(matchStore),
  removeTag: matchStore.removeTag.bind(matchStore),
  setNotes: matchStore.setNotes.bind(matchStore),
  updateMatch: matchStore.updateMatch.bind(matchStore)
}

// Re-export types
export type { MatchWithMeta, MatchTag }
