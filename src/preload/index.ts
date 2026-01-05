import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// LCU API for renderer
const lcuAPI = {
  connect: (): Promise<boolean> => ipcRenderer.invoke('lcu:connect'),
  isConnected: (): Promise<boolean> => ipcRenderer.invoke('lcu:isConnected'),
  getSummoner: (): Promise<unknown> => ipcRenderer.invoke('lcu:getSummoner'),
  getRankedStats: (): Promise<unknown> => ipcRenderer.invoke('lcu:getRankedStats'),
  getMatchHistory: (count?: number): Promise<unknown> => ipcRenderer.invoke('lcu:getMatchHistory', count),
  disconnect: (): Promise<boolean> => ipcRenderer.invoke('lcu:disconnect'),

  // Event listeners for real-time updates
  // Remove existing listeners before adding new ones to prevent memory leaks
  onSummonerChange: (callback: (summoner: unknown) => void): void => {
    ipcRenderer.removeAllListeners('lcu:summoner-changed')
    ipcRenderer.on('lcu:summoner-changed', (_, summoner) => callback(summoner))
  },
  onConnectionStatus: (callback: (status: { connected: boolean }) => void): void => {
    ipcRenderer.removeAllListeners('lcu:connection-status')
    ipcRenderer.on('lcu:connection-status', (_, status) => callback(status))
  },
  onGameflowEvent: (callback: (event: { phase: string }) => void): void => {
    ipcRenderer.removeAllListeners('lcu:gameflow-event')
    ipcRenderer.on('lcu:gameflow-event', (_, event) => callback(event))
  },
  removeAllListeners: (): void => {
    ipcRenderer.removeAllListeners('lcu:summoner-changed')
    ipcRenderer.removeAllListeners('lcu:connection-status')
    ipcRenderer.removeAllListeners('lcu:gameflow-event')
  }
}

// Store API for persistence
const storeAPI = {
  getAccounts: (): Promise<unknown[]> => ipcRenderer.invoke('store:getAccounts'),
  addAccount: (account: unknown): Promise<void> => ipcRenderer.invoke('store:addAccount', account),
  removeAccount: (puuid: string): Promise<void> => ipcRenderer.invoke('store:removeAccount', puuid),
  getMatchMeta: (puuid: string, gameId: number): Promise<unknown> =>
    ipcRenderer.invoke('store:getMatchMeta', puuid, gameId),
  setMatchMeta: (puuid: string, gameId: number, meta: unknown): Promise<void> =>
    ipcRenderer.invoke('store:setMatchMeta', puuid, gameId, meta),
  getAllMatchMeta: (puuid: string): Promise<unknown> =>
    ipcRenderer.invoke('store:getAllMatchMeta', puuid),
  getCachedAccountData: (puuid: string): Promise<unknown> =>
    ipcRenderer.invoke('store:getCachedAccountData', puuid),
  setCachedAccountData: (puuid: string, data: unknown): Promise<void> =>
    ipcRenderer.invoke('store:setCachedAccountData', puuid, data),
  clearAllCachedData: (): Promise<void> =>
    ipcRenderer.invoke('store:clearAllCachedData')
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('lcu', lcuAPI)
    contextBridge.exposeInMainWorld('store', storeAPI)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.lcu = lcuAPI
  // @ts-ignore (define in dts)
  window.store = storeAPI
}
