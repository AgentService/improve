import { Button } from '@/components/ui/button'
import type { InitState } from '../hooks/useAppInit'

interface LoadingScreenProps {
  state: InitState
  onRetry: () => void
}

export function LoadingScreen({ state, onRetry }: LoadingScreenProps) {
  const hasErrors = state.failedTasks.length > 0

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-background">
      <div className="text-center space-y-8 max-w-md">
        {/* Logo/Title */}
        <div>
          <h1 className="text-4xl font-bold text-primary mb-2">League Companion</h1>
          <p className="text-muted-foreground text-sm">Initializing systems...</p>
        </div>

        {state.isLoading && (
          <div className="space-y-4">
            {/* Progress bar */}
            <div className="h-1 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-500 ease-out"
                style={{ width: `${state.progress}%` }}
              />
            </div>

            {/* Current task */}
            <p className="text-sm text-muted-foreground">{state.currentTask || 'Starting up...'}</p>

            {/* Animated dots */}
            <div className="flex justify-center gap-1">
              <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <div
                className="w-2 h-2 rounded-full bg-primary animate-pulse"
                style={{ animationDelay: '0.2s' }}
              />
              <div
                className="w-2 h-2 rounded-full bg-primary animate-pulse"
                style={{ animationDelay: '0.4s' }}
              />
            </div>
          </div>
        )}

        {!state.isLoading && hasErrors && (
          <div className="space-y-6">
            <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20">
              <p className="font-medium text-red-400 mb-2">Connection Failed</p>
              {state.failedTasks.map((task) => (
                <p key={task.id} className="text-sm text-muted-foreground">
                  {task.error}
                </p>
              ))}
            </div>
            <Button onClick={onRetry} className="bg-primary hover:bg-primary/90">
              Retry Connection
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
