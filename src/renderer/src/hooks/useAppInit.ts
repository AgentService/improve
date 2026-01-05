import { useState, useEffect, useCallback } from 'react'

export interface InitTask {
  id: string
  name: string
  run: () => Promise<void>
  optional?: boolean // If true, failure won't block app startup
}

export interface InitState {
  isLoading: boolean
  isReady: boolean
  currentTask: string | null
  completedTasks: string[]
  failedTasks: { id: string; error: string }[]
  progress: number // 0-100
}

export function useAppInit(tasks: InitTask[]) {
  const [state, setState] = useState<InitState>({
    isLoading: true,
    isReady: false,
    currentTask: null,
    completedTasks: [],
    failedTasks: [],
    progress: 0
  })

  const runInitialization = useCallback(async () => {
    const completed: string[] = []
    const failed: { id: string; error: string }[] = []

    for (let i = 0; i < tasks.length; i++) {
      const task = tasks[i]

      setState((prev) => ({
        ...prev,
        currentTask: task.name,
        progress: Math.round((i / tasks.length) * 100)
      }))

      try {
        await task.run()
        completed.push(task.id)
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Unknown error'
        console.error(`Init task "${task.id}" failed:`, errorMsg)

        if (!task.optional) {
          failed.push({ id: task.id, error: errorMsg })
        }
      }
    }

    setState({
      isLoading: false,
      isReady: failed.length === 0,
      currentTask: null,
      completedTasks: completed,
      failedTasks: failed,
      progress: 100
    })
  }, [tasks])

  useEffect(() => {
    runInitialization()
  }, [runInitialization])

  const retry = useCallback(() => {
    setState({
      isLoading: true,
      isReady: false,
      currentTask: null,
      completedTasks: [],
      failedTasks: [],
      progress: 0
    })
    runInitialization()
  }, [runInitialization])

  return { ...state, retry }
}
