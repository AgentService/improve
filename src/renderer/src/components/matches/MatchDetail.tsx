import { useState, useEffect, useRef } from 'react'
import type { MatchWithMeta, MatchTag } from './MatchCard'

interface MatchDetailProps {
  match: MatchWithMeta
  onUpdate: (match: MatchWithMeta) => void
}

const ALL_TAGS: { id: MatchTag; label: string; className: string }[] = [
  { id: 'fed', label: 'Fed', className: 'bg-green-500/20 text-green-400 border-green-500/30' },
  { id: 'carried', label: 'Carried', className: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
  { id: 'bad-draft', label: 'Bad Draft', className: 'bg-orange-500/20 text-orange-400 border-orange-500/30' },
  { id: 'tilted', label: 'Tilted', className: 'bg-red-500/20 text-red-400 border-red-500/30' },
  { id: 'good-macro', label: 'Good Macro', className: 'bg-purple-500/20 text-purple-400 border-purple-500/30' },
  { id: 'bad-cs', label: 'Bad CS', className: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' },
  { id: 'team-diff', label: 'Team Diff', className: 'bg-gray-500/20 text-gray-400 border-gray-500/30' },
  { id: 'outplayed', label: 'Outplayed', className: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30' }
]

export function MatchDetail({ match, onUpdate }: MatchDetailProps) {
  const [notes, setNotes] = useState(match.notes || '')
  const [tags, setTags] = useState<MatchTag[]>(match.tags)
  const [reviewed, setReviewed] = useState(match.reviewed)
  const [saving, setSaving] = useState(false)
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const isFirstRender = useRef(true)

  // Reset state when match changes
  useEffect(() => {
    setNotes(match.notes || '')
    setTags(match.tags)
    setReviewed(match.reviewed)
    isFirstRender.current = true
  }, [match.gameId])

  // Auto-save with debounce
  useEffect(() => {
    // Skip first render to avoid saving on initial load
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }

    // Clear previous timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }

    setSaving(true)
    saveTimeoutRef.current = setTimeout(() => {
      onUpdate({
        ...match,
        notes,
        tags,
        reviewed
      })
      setSaving(false)
    }, 500)

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
    }
  }, [notes, tags, reviewed])

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const toggleTag = (tagId: MatchTag) => {
    setTags((prev) =>
      prev.includes(tagId) ? prev.filter((t) => t !== tagId) : [...prev, tagId]
    )
  }

  const kda = match.deaths === 0
    ? 'Perfect'
    : ((match.kills + match.assists) / match.deaths).toFixed(2)

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-border">
        <h2 className="text-lg font-semibold">Match Details</h2>
        <div className="text-xs text-muted-foreground">
          {saving ? (
            <span className="flex items-center gap-1">
              <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Saving...
            </span>
          ) : (
            <span className="text-green-400">Auto-saved</span>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6 space-y-6">
        {/* Match summary */}
        <div
          className={`p-6 rounded-lg border ${
            match.win
              ? 'bg-green-500/5 border-green-500/20'
              : 'bg-red-500/5 border-red-500/20'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <span className={`text-2xl font-bold ${match.win ? 'text-green-400' : 'text-red-400'}`}>
                {match.win ? 'VICTORY' : 'DEFEAT'}
              </span>
              <p className="text-muted-foreground mt-1">{formatDuration(match.gameDuration)}</p>
            </div>
            <div className="text-right">
              <div className="font-mono text-3xl">
                <span className="text-green-400">{match.kills}</span>
                <span className="text-muted-foreground"> / </span>
                <span className="text-red-400">{match.deaths}</span>
                <span className="text-muted-foreground"> / </span>
                <span className="text-primary">{match.assists}</span>
              </div>
              <p className="text-muted-foreground">{kda} KDA</p>
            </div>
          </div>
        </div>

        {/* Review status */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setReviewed(!reviewed)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
              reviewed
                ? 'bg-green-500/10 border-green-500/30 text-green-400'
                : 'bg-secondary border-border text-muted-foreground hover:text-foreground'
            }`}
          >
            {reviewed ? (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <div className="w-5 h-5 rounded-full border border-current" />
            )}
            <span>{reviewed ? 'Reviewed' : 'Mark as Reviewed'}</span>
          </button>
        </div>

        {/* Tags */}
        <div>
          <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-3">
            Tags
          </h3>
          <div className="flex flex-wrap gap-2">
            {ALL_TAGS.map((tag) => (
              <button
                key={tag.id}
                onClick={() => toggleTag(tag.id)}
                className={`px-3 py-1.5 rounded-lg border transition-all ${
                  tags.includes(tag.id)
                    ? tag.className
                    : 'bg-secondary border-border text-muted-foreground hover:text-foreground'
                }`}
              >
                {tag.label}
              </button>
            ))}
          </div>
        </div>

        {/* Notes */}
        <div>
          <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-3">
            Notes
          </h3>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="What happened this game? What could you improve?"
            className="w-full h-40 p-4 bg-card border border-border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary placeholder:text-muted-foreground"
          />
        </div>
      </div>
    </div>
  )
}
