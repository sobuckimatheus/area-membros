'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
import { Camera, Loader2, Check } from 'lucide-react'
import { updateProfile } from '@/lib/actions/profile'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export function ProfileEdit({ initialName, initialAvatar }: { initialName: string; initialAvatar: string | null }) {
  const router = useRouter()
  const [name, setName] = useState(initialName)
  const [avatar, setAvatar] = useState<string | null>(initialAvatar)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  async function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setError(null); setUploading(true); setSaved(false)
    try {
      if (!file.type.startsWith('image')) throw new Error('Selecione uma imagem.')
      if (file.size > 8 * 1024 * 1024) throw new Error('Imagem muito grande (máx. 8MB).')
      const ext = (file.type.split('/')[1] || 'jpg').replace(/[^a-z0-9]/gi, '')
      const res = await fetch('/api/testimonials/upload-url', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ext, kind: 'image' }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || 'Falha no upload')
      const { error: upErr } = await supabase.storage.from(d.bucket).uploadToSignedUrl(d.path, d.token, file, { contentType: file.type })
      if (upErr) throw new Error('Falha ao enviar a imagem.')
      setAvatar(d.publicUrl)
    } catch (err: any) { setError(err.message) } finally { setUploading(false); if (fileRef.current) fileRef.current.value = '' }
  }

  async function save() {
    setSaving(true); setError(null); setSaved(false)
    try {
      await updateProfile({ name, avatarUrl: avatar })
      setSaved(true)
      router.refresh()
    } catch (err: any) { setError(err.message) } finally { setSaving(false) }
  }

  const initial = (name || 'U').charAt(0).toUpperCase()

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center gap-5">
        <div className="relative">
          {avatar ? (
            <img src={avatar} alt="" className="h-20 w-20 rounded-full object-cover" />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-sidebar text-2xl font-medium text-sidebar-foreground">{initial}</div>
          )}
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="absolute -bottom-1 -right-1 rounded-full bg-primary p-2 text-primary-foreground shadow hover:opacity-90"
            aria-label="Alterar foto"
          >
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
          </button>
          <input ref={fileRef} type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
        </div>
        <div className="flex-1">
          <label className="text-sm font-medium text-foreground">Nome</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Seu nome"
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>
      </div>

      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}

      <div className="mt-4 flex items-center gap-3">
        <button
          onClick={save}
          disabled={saving || uploading}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Salvar
        </button>
        {saved && <span className="text-sm text-accent">Perfil atualizado ✓</span>}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Sua foto aparece na comunidade e nos depoimentos.</p>
    </div>
  )
}
