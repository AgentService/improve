export type LogType = 'info' | 'success' | 'warning' | 'error' | 'action'

export interface LogEntry {
  id: string
  timestamp: Date
  message: string
  type: LogType
}

type LogListener = (entry: LogEntry) => void

class AppLogger {
  private listeners: Set<LogListener> = new Set()
  private logs: LogEntry[] = []
  private maxLogs = 100

  subscribe(listener: LogListener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  getLogs(): LogEntry[] {
    return [...this.logs]
  }

  private addLog(type: LogType, message: string) {
    const entry: LogEntry = {
      id: crypto.randomUUID(),
      timestamp: new Date(),
      message,
      type
    }

    this.logs.push(entry)

    // Keep only last N logs
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs)
    }

    // Notify listeners
    this.listeners.forEach((listener) => listener(entry))

    // Also log to console in dev
    console.log(`[${type.toUpperCase()}] ${message}`)
  }

  info(message: string) {
    this.addLog('info', message)
  }

  success(message: string) {
    this.addLog('success', message)
  }

  warning(message: string) {
    this.addLog('warning', message)
  }

  error(message: string) {
    this.addLog('error', message)
  }

  action(message: string) {
    this.addLog('action', message)
  }
}

// Singleton instance
export const logger = new AppLogger()

// Auto-detect and log changes between two objects
export function logChanges<T extends Record<string, unknown>>(oldObj: T, newObj: T): void {
  for (const key of Object.keys(newObj)) {
    const oldVal = oldObj[key]
    const newVal = newObj[key]

    // Arrays: detect added/removed
    if (Array.isArray(newVal) && Array.isArray(oldVal)) {
      const added = newVal.filter((v) => !oldVal.includes(v))
      const removed = oldVal.filter((v) => !newVal.includes(v))
      if (added.length) logger.action(`Added ${key}: ${added.join(', ')}`)
      if (removed.length) logger.action(`Removed ${key}: ${removed.join(', ')}`)
    }
    // Booleans: enabled/disabled
    else if (typeof newVal === 'boolean' && oldVal !== newVal) {
      logger.action(`${newVal ? 'Enabled' : 'Disabled'} ${key}`)
    }
    // Strings/numbers: changed
    else if (oldVal !== newVal) {
      logger.action(`Updated ${key}`)
    }
  }
}
