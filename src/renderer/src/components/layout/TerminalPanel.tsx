import { useState, useEffect, useRef } from 'react'
import { logger, LogEntry, LogType } from '../../lib/logger'

export function TerminalPanel() {
  const [logs, setLogs] = useState<LogEntry[]>(() => logger.getLogs())
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Subscribe to new logs
    const unsubscribe = logger.subscribe((entry) => {
      setLogs((prev) => [...prev, entry])
    })

    return unsubscribe
  }, [])

  // Auto-scroll to bottom when new logs arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [logs])

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    })
  }

  const getTypeColor = (type: LogType) => {
    switch (type) {
      case 'success':
        return 'text-green-400'
      case 'warning':
        return 'text-yellow-400'
      case 'error':
        return 'text-red-400'
      case 'action':
        return 'text-purple-400'
      default:
        return 'text-primary'
    }
  }

  const getTypePrefix = (type: LogType) => {
    switch (type) {
      case 'success':
        return '✓'
      case 'warning':
        return '⚠'
      case 'error':
        return '✗'
      case 'action':
        return '→'
      default:
        return '•'
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-border">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Terminal
        </span>
        <span className="text-xs text-muted-foreground">{logs.length} entries</span>
      </div>

      {/* Log entries */}
      <div ref={scrollRef} className="flex-1 overflow-auto p-4 font-mono text-sm space-y-1">
        {logs.length === 0 && (
          <div className="text-muted-foreground">Waiting for events...</div>
        )}
        {logs.map((log) => (
          <div key={log.id} className="flex gap-2">
            <span className="text-muted-foreground shrink-0">[{formatTime(log.timestamp)}]</span>
            <span className={`shrink-0 ${getTypeColor(log.type)}`}>{getTypePrefix(log.type)}</span>
            <span className={getTypeColor(log.type)}>{log.message}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
