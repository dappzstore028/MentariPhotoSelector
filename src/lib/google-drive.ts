import type { FileItem } from '../types'
import { extensionOf, makeFileItem } from './file-system'
import type { StorageAdapter, StorageFolder } from './storage-adapter'

declare global {
  interface Window {
    google?: any
    gapi?: any
  }
}

export interface DriveConfig {
  clientId: string
  apiKey: string
  appId: string
}

export interface DriveFolder {
  id: string
  name: string
}

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive.readonly'

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`)
    if (existing) {
      resolve()
      return
    }
    const script = document.createElement('script')
    script.src = src
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error(`Tidak dapat memuat ${src}`))
    document.head.appendChild(script)
  })
}

export class GoogleDriveClient implements StorageAdapter {
  readonly kind = 'drive' as const
  private accessToken = ''
  private tokenClient: any
  private config: DriveConfig

  constructor(config: DriveConfig) {
    this.config = config
  }

  get configured(): boolean {
    return Boolean(this.config.clientId && this.config.apiKey && this.config.appId)
  }

  async connect(): Promise<void> {
    if (!this.configured) throw new Error('Google Drive belum dikonfigurasi. Isi VITE_GOOGLE_CLIENT_ID, VITE_GOOGLE_API_KEY, dan VITE_GOOGLE_APP_ID.')
    await Promise.all([
      loadScript('https://apis.google.com/js/api.js'),
      loadScript('https://accounts.google.com/gsi/client'),
    ])
    await new Promise<void>((resolve, reject) => {
      window.gapi.load('client:picker', async () => {
        try {
          await window.gapi.client.init({ apiKey: this.config.apiKey, discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/drive/v3/rest'] })
          resolve()
        } catch (error) {
          reject(error)
        }
      })
    })
    await new Promise<void>((resolve, reject) => {
      this.tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: this.config.clientId,
        scope: DRIVE_SCOPE,
        callback: (response: any) => {
          if (response.error) reject(new Error(response.error))
          else {
            this.accessToken = response.access_token
            resolve()
          }
        },
      })
      this.tokenClient.requestAccessToken({ prompt: 'consent' })
    })
  }

  async pickFolder(): Promise<StorageFolder> {
    if (!this.accessToken) await this.connect()
    return new Promise((resolve, reject) => {
      const picker = new window.google.picker.PickerBuilder()
        .setDeveloperKey(this.config.apiKey)
        .setAppId(this.config.appId)
        .setOAuthToken(this.accessToken)
        .addView(new window.google.picker.DocsView(window.google.picker.ViewId.FOLDERS).setSelectFolderEnabled(true))
        .setCallback((data: any) => {
          if (data.action === window.google.picker.Action.PICKED) {
            const item = data.docs?.[0]
            resolve({ id: item.id, name: item.name })
          }
          if (data.action === window.google.picker.Action.CANCEL) reject(new Error('Pemilihan folder Google Drive dibatalkan.'))
        })
        .build()
      picker.setVisible(true)
    })
  }

  async listFiles(folderId: string, recursive = true): Promise<FileItem[]> {
    if (!this.accessToken) await this.connect()
    const files: FileItem[] = []
    const queue = [folderId]
    while (queue.length) {
      const parent = queue.shift()!
      let pageToken: string | undefined
      do {
        const response = await window.gapi.client.drive.files.list({
          q: `'${parent}' in parents and trashed = false`,
          pageSize: 1000,
          pageToken,
          fields: 'nextPageToken,files(id,name,mimeType,size,modifiedTime)',
        })
        for (const item of response.result.files ?? []) {
          if (item.mimeType === 'application/vnd.google-apps.folder') {
            if (recursive) queue.push(item.id)
            continue
          }
          const ext = extensionOf(item.name)
          const pseudoFile = new File([], item.name, { type: item.mimeType })
          files.push({ ...makeFileItem(pseudoFile, item.name), id: item.id, driveId: item.id, size: Number(item.size ?? 0), modifiedAt: Date.parse(item.modifiedTime ?? '') })
          void ext
        }
        pageToken = response.result.nextPageToken
      } while (pageToken)
    }
    return files
  }

  async download(fileId: string): Promise<Blob> {
    if (!this.accessToken) await this.connect()
    const response = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&key=${encodeURIComponent(this.config.apiKey)}`, { headers: { Authorization: `Bearer ${this.accessToken}` } })
    if (!response.ok) throw new Error(`Google Drive gagal mengunduh file (${response.status}).`)
    return response.blob()
  }

  async copy(fileId: string, destinationFolderId: string, name?: string): Promise<void> {
    if (!this.accessToken) await this.connect()
    await window.gapi.client.drive.files.copy({ fileId, resource: { name, parents: [destinationFolderId] } })
  }

  async move(fileId: string, destinationFolderId: string, previousParentId?: string): Promise<void> {
    if (!this.accessToken) await this.connect()
    await window.gapi.client.drive.files.update({ fileId, addParents: destinationFolderId, removeParents: previousParentId })
  }
}

export const driveClient = new GoogleDriveClient({
  clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '',
  apiKey: import.meta.env.VITE_GOOGLE_API_KEY ?? '',
  appId: import.meta.env.VITE_GOOGLE_APP_ID ?? '',
})
