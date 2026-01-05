import type { MatchHistoryGame } from '../../../../preload/index.d'

// Tags that can be applied to matches
export type MatchTag =
  | 'fed'
  | 'carried'
  | 'bad-draft'
  | 'tilted'
  | 'good-macro'
  | 'bad-cs'
  | 'team-diff'
  | 'outplayed'

export interface MatchWithMeta extends MatchHistoryGame {
  reviewed: boolean
  tags: MatchTag[]
  notes?: string
}

interface MatchCardProps {
  match: MatchWithMeta
  onClick: () => void
}

const TAG_STYLES: Record<MatchTag, { label: string; className: string }> = {
  fed: { label: 'Fed', className: 'bg-green-500/20 text-green-400' },
  carried: { label: 'Carried', className: 'bg-blue-500/20 text-blue-400' },
  'bad-draft': { label: 'Bad Draft', className: 'bg-orange-500/20 text-orange-400' },
  tilted: { label: 'Tilted', className: 'bg-red-500/20 text-red-400' },
  'good-macro': { label: 'Good Macro', className: 'bg-purple-500/20 text-purple-400' },
  'bad-cs': { label: 'Bad CS', className: 'bg-yellow-500/20 text-yellow-400' },
  'team-diff': { label: 'Team Diff', className: 'bg-gray-500/20 text-gray-400' },
  outplayed: { label: 'Outplayed', className: 'bg-cyan-500/20 text-cyan-400' }
}

export function MatchCard({ match, onClick }: MatchCardProps) {
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const formatTimeAgo = (timestamp: number) => {
    const diff = Date.now() - timestamp
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const days = Math.floor(hours / 24)

    if (days > 0) return `${days}d ago`
    if (hours > 0) return `${hours}h ago`
    return 'Just now'
  }

  const kda = match.deaths === 0
    ? 'Perfect'
    : ((match.kills + match.assists) / match.deaths).toFixed(1)

  return (
    <div
      onClick={onClick}
      className={`flex items-center gap-4 p-4 rounded-lg border cursor-pointer transition-all hover:bg-card/80 ${
        match.win
          ? 'bg-green-500/5 border-green-500/20 hover:border-green-500/40'
          : 'bg-red-500/5 border-red-500/20 hover:border-red-500/40'
      }`}
    >
      {/* Review status */}
      <div className="w-6 flex-shrink-0">
        {match.reviewed ? (
          <div className="w-5 h-5 rounded-full bg-green-500/20 flex items-center justify-center">
            <svg className="w-3 h-3 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        ) : (
          <div className="w-5 h-5 rounded-full border border-muted-foreground/30" />
        )}
      </div>

      {/* Win/Loss indicator */}
      <div className={`w-14 flex-shrink-0 font-medium ${match.win ? 'text-green-400' : 'text-red-400'}`}>
        {match.win ? 'WIN' : 'LOSS'}
      </div>

      {/* Game info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-3">
          <span className="text-muted-foreground text-sm">{formatDuration(match.gameDuration)}</span>
          <span className="text-muted-foreground text-xs">{formatTimeAgo(match.gameCreation)}</span>
        </div>

        {/* Tags */}
        {match.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {match.tags.map((tag) => (
              <span
                key={tag}
                className={`px-1.5 py-0.5 text-xs rounded ${TAG_STYLES[tag].className}`}
              >
                {TAG_STYLES[tag].label}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* KDA */}
      <div className="text-right flex-shrink-0">
        <div className="font-mono text-lg">
          <span className="text-green-400">{match.kills}</span>
          <span className="text-muted-foreground"> / </span>
          <span className="text-red-400">{match.deaths}</span>
          <span className="text-muted-foreground"> / </span>
          <span className="text-primary">{match.assists}</span>
        </div>
        <div className="text-xs text-muted-foreground">{kda} KDA</div>
      </div>

      {/* Arrow indicator */}
      <div className="flex-shrink-0 text-muted-foreground">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </div>
    </div>
  )
}
