'use client'

import { useRef, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
import { ImagePlus, Mic, Upload, X, Loader2, Send, Square } from 'lucide-react'
import { createTestimonial } from '@/lib/actions/testimonials'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

function extFromType(type: string): string {
  if (type.includes('webm')) return 'webm'
  if (type.includes('mp4')) return 'mp4'
  if (type.includes('mpeg')) return 'mp3'
  if (type.includes('ogg')) return 'ogg'
  if (type.includes('quicktime')) return 'mov'
  if (type.includes('png')) return 'png'
  if (type.includes('jpeg') || type.includes('jpg')) return 'jpg'
  if (type.includes('webp')) return 'webp'
  return (type.split('/')[1] || 'bin').replace(/[^a-z0-9]/gi, '')
}

async function uploadFile(file: Blob, kind: 'image' | 'audio' | 'video'): Promise<string> {
  const ext = extFromType(file.type)
  const res = await fetch('/api/testimonials/upload-url', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ext, kind }),
  })
  const d = await res.json()
  if (!res.ok) throw new Error(d.error || 'Falha ao preparar upload')
  const { error } = await supabase.storage.from(d.bucket).uploadToSignedUrl(d.path, d.token, file, {
    contentType: file.type || 'application/octet-stream',
  })
  if (error) throw new Error('Falha ao enviar o arquivo. Tente um arquivo menor.')
  return d.publicUrl as string
}

function pickRecorderMime(video: boolean): string {
  const cands = video
    ? ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']
    : ['audio/webm', 'audio/mp4', 'audio/ogg']
  for (const c of cands) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c)) return c
  }
  return ''
}

export function TestimonialForm() {
  const router = useRouter()
  const [content, setContent] = useState('')
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [mediaUrl, setMediaUrl] = useState<string | null>(null)
  const [mediaType, setMediaType] = useState<'AUDIO' | 'VIDEO' | null>(null)
  const [anonymous, setAnonymous] = useState(false)
  const [busy, setBusy] = useState<string | null>(null) // 'image' | 'media' | 'submit'
  const [recording, setRecording] = useState<'audio' | 'video' | null>(null)
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const imgRef = useRef<HTMLInputElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<BlobPart[]>([])
  const streamRef = useRef<MediaStream | null>(null)
  const videoPreviewRef = useRef<HTMLVideoElement>(null)
  const timerRef = useRef<any>(null)

  useEffect(() => () => stopStream(), [])

  function stopStream() {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    if (timerRef.current) clearInterval(timerRef.current)
  }

  async function handleImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setError(null); setBusy('image')
    try {
      if (file.size > 8 * 1024 * 1024) throw new Error('Imagem muito grande (máx. 8MB).')
      const url = await uploadFile(file, 'image')
      setImageUrl(url)
    } catch (err: any) { setError(err.message) } finally { setBusy(null); if (imgRef.current) imgRef.current.value = '' }
  }

  async function handleMediaFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setError(null); setBusy('media')
    try {
      if (file.type.startsWith('video')) throw new Error('Vídeo está temporariamente indisponível. Envie áudio ou imagem.')
      if (file.size > 25 * 1024 * 1024) throw new Error('Arquivo muito grande (máx. 25MB).')
      const url = await uploadFile(file, 'audio')
      setMediaUrl(url); setMediaType('AUDIO')
    } catch (err: any) { setError(err.message) } finally { setBusy(null); if (fileRef.current) fileRef.current.value = '' }
  }

  async function startRecording(kind: 'audio' | 'video') {
    setError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia(
        kind === 'video' ? { audio: true, video: { facingMode: 'user' } } : { audio: true }
      )
      streamRef.current = stream
      if (kind === 'video' && videoPreviewRef.current) {
        videoPreviewRef.current.srcObject = stream
        videoPreviewRef.current.play().catch(() => {})
      }
      const mime = pickRecorderMime(kind === 'video')
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined)
      chunksRef.current = []
      rec.ondataavailable = (ev) => { if (ev.data.size > 0) chunksRef.current.push(ev.data) }
      rec.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || (kind === 'video' ? 'video/webm' : 'audio/webm') })
        stopStream()
        setRecording(null)
        setBusy('media')
        try {
          const url = await uploadFile(blob, kind)
          setMediaUrl(url); setMediaType(kind === 'video' ? 'VIDEO' : 'AUDIO')
        } catch (err: any) { setError(err.message) } finally { setBusy(null) }
      }
      recorderRef.current = rec
      rec.start()
      setRecording(kind); setSeconds(0)
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000)
    } catch {
      setError('Não foi possível acessar câmera/microfone. Verifique as permissões do navegador.')
      stopStream(); setRecording(null)
    }
  }

  function stopRecording() {
    recorderRef.current?.stop()
  }

  function removeMedia() { setMediaUrl(null); setMediaType(null) }

  async function submit() {
    if (!content.trim() && !imageUrl && !mediaUrl) { setError('Escreva algo ou adicione imagem/áudio/vídeo.'); return }
    setBusy('submit'); setError(null)
    try {
      await createTestimonial({ content, imageUrl, mediaUrl, mediaType: mediaType ?? 'NONE', isAnonymous: anonymous })
      setContent(''); setImageUrl(null); setMediaUrl(null); setMediaType(null); setAnonymous(false)
      router.refresh()
    } catch (err: any) { setError(err.message) } finally { setBusy(null) }
  }

  const uploading = busy === 'image' || busy === 'media'

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Conte a sua história, o que Deus tem feito na sua vida..."
        rows={4}
        className="w-full resize-none bg-transparent text-foreground placeholder:text-muted-foreground focus:outline-none"
      />

      {/* Prévia de mídia */}
      {imageUrl && (
        <div className="relative mt-2 w-fit">
          <img src={imageUrl} alt="" className="max-h-56 rounded-lg" />
          <button onClick={() => setImageUrl(null)} className="absolute -right-2 -top-2 rounded-full bg-foreground p-1 text-background" aria-label="Remover imagem"><X className="h-3.5 w-3.5" /></button>
        </div>
      )}
      {mediaUrl && mediaType === 'VIDEO' && (
        <div className="relative mt-2 w-fit">
          <video src={mediaUrl} controls className="max-h-64 rounded-lg bg-black" />
          <button onClick={removeMedia} className="absolute -right-2 -top-2 rounded-full bg-foreground p-1 text-background" aria-label="Remover vídeo"><X className="h-3.5 w-3.5" /></button>
        </div>
      )}
      {mediaUrl && mediaType === 'AUDIO' && (
        <div className="mt-2 flex items-center gap-2">
          <audio src={mediaUrl} controls className="w-full max-w-sm" />
          <button onClick={removeMedia} className="rounded-full p-1 text-muted-foreground hover:text-destructive" aria-label="Remover áudio"><X className="h-4 w-4" /></button>
        </div>
      )}

      {/* Gravação em andamento */}
      {recording && (
        <div className="mt-3 rounded-lg border border-border bg-muted p-3">
          {recording === 'video' && (
            <video ref={videoPreviewRef} muted playsInline className="mb-2 max-h-64 w-full rounded-lg bg-black" />
          )}
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-medium text-destructive">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-destructive" />
              Gravando {recording === 'video' ? 'vídeo' : 'áudio'} · {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
            </span>
            <button onClick={stopRecording} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
              <Square className="h-4 w-4" /> Parar
            </button>
          </div>
        </div>
      )}

      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}

      {/* Ações */}
      {!recording && (
        <>
        <label className="mt-3 flex w-fit cursor-pointer items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={anonymous}
            onChange={(e) => setAnonymous(e.target.checked)}
            className="h-4 w-4 rounded border-border accent-[#2e3b28]"
          />
          Publicar como anônima (não mostrar meu nome)
        </label>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button onClick={() => imgRef.current?.click()} disabled={uploading} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted disabled:opacity-50">
            {busy === 'image' ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />} Foto
          </button>
          <input ref={imgRef} type="file" accept="image/*" onChange={handleImage} className="hidden" />

          <button onClick={() => startRecording('audio')} disabled={uploading} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted disabled:opacity-50">
            <Mic className="h-4 w-4" /> Gravar áudio
          </button>

          <button onClick={() => fileRef.current?.click()} disabled={uploading} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted disabled:opacity-50">
            {busy === 'media' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Enviar áudio
          </button>
          <input ref={fileRef} type="file" accept="audio/*" onChange={handleMediaFile} className="hidden" />

          <button onClick={submit} disabled={busy === 'submit' || uploading} className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">
            {busy === 'submit' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Publicar
          </button>
        </div>
        </>
      )}
    </div>
  )
}
