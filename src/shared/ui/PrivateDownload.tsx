import { useState } from 'react'
import api from '../../api/axios'

export type Original = { name: string; size: number }

export default function PrivateDownload({ path, file }: { path: string; file: Original }) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  async function download() {
    setBusy(true)
    setFailed(false)
    try {
      const { data } = await api.post<Blob>(path + '/download', {}, { responseType: 'blob' })
      const a = document.createElement('a')
      a.rel = 'noreferrer noopener'
      a.download = file.name
      if (data.type.startsWith('application/json')) {
        const link = new URL(JSON.parse(await data.text()).url)
        if (link.protocol !== 'https:' || !link.hostname.endsWith('.r2.cloudflarestorage.com'))
          throw new Error()
        a.href = link.href
      } else {
        const url = URL.createObjectURL(data)
        a.href = url
        setTimeout(() => URL.revokeObjectURL(url), 60000)
      }
      a.click()
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }
  return (
    <span>
      <button
        type="button"
        className="mr-3 font-medium underline disabled:opacity-50"
        disabled={busy}
        onClick={download}
      >
        {busy ? 'Preparing...' : 'Download original'} ({Math.ceil(file.size / 1024)} KB)
      </button>
      {failed && <span role="alert">Download unavailable. Please try again.</span>}
    </span>
  )
}
