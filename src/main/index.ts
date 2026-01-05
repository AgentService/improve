import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import {
  connectToClient,
  isConnected,
  getCurrentSummoner,
  getRankedStats,
  getMatchHistory,
  disconnect,
  onSummonerChange,
  onConnectionStatusChange,
  onGameflowEvent
} from './modules/lcu'
import { appStore, AccountInfo, MatchMeta, CachedAccountData } from './modules/store'

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  // Create the browser window.
  mainWindow = new BrowserWindow({
    width: 1800,
    height: 1000,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // LCU IPC handlers
  ipcMain.handle('lcu:connect', async () => {
    return await connectToClient()
  })

  ipcMain.handle('lcu:isConnected', () => {
    return isConnected()
  })

  ipcMain.handle('lcu:getSummoner', async () => {
    return await getCurrentSummoner()
  })

  ipcMain.handle('lcu:getRankedStats', async () => {
    return await getRankedStats()
  })

  ipcMain.handle('lcu:getMatchHistory', async (_event, count: number = 10) => {
    return await getMatchHistory(count)
  })

  ipcMain.handle('lcu:disconnect', () => {
    disconnect()
    return true
  })

  // Store IPC handlers
  ipcMain.handle('store:getAccounts', () => {
    return appStore.getAccounts()
  })

  ipcMain.handle('store:addAccount', (_event, account: Omit<AccountInfo, 'lastUsed'>) => {
    appStore.addAccount(account)
  })

  ipcMain.handle('store:removeAccount', (_event, puuid: string) => {
    appStore.removeAccount(puuid)
  })

  ipcMain.handle('store:getMatchMeta', (_event, puuid: string, gameId: number) => {
    return appStore.getMatchMeta(puuid, gameId)
  })

  ipcMain.handle('store:setMatchMeta', (_event, puuid: string, gameId: number, meta: MatchMeta) => {
    appStore.setMatchMeta(puuid, gameId, meta)
  })

  ipcMain.handle('store:getAllMatchMeta', (_event, puuid: string) => {
    return appStore.getAllMatchMeta(puuid)
  })

  ipcMain.handle('store:getCachedAccountData', (_event, puuid: string) => {
    return appStore.getCachedAccountData(puuid)
  })

  ipcMain.handle('store:setCachedAccountData', (_event, puuid: string, data: CachedAccountData) => {
    appStore.setCachedAccountData(puuid, data)
  })

  ipcMain.handle('store:clearAllCachedData', () => {
    appStore.clearAllCachedData()
  })

  createWindow()

  // Forward LCU events to renderer
  onSummonerChange((summoner) => {
    mainWindow?.webContents.send('lcu:summoner-changed', summoner)
  })

  onConnectionStatusChange((connected) => {
    mainWindow?.webContents.send('lcu:connection-status', { connected })
  })

  onGameflowEvent((phase) => {
    mainWindow?.webContents.send('lcu:gameflow-event', { phase })
  })

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
