import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/actions/auth'
import { createClient } from '@supabase/supabase-js'

const BUCKET = 'course-images'
const ALLOWED = ['image', 'audio', 'video']

/**
 * Gera uma URL assinada para upload direto do navegador ao Supabase Storage.
 * Assim, arquivos grandes (vídeo/áudio) não passam pela API (limite da Vercel).
 * Qualquer aluna logada pode enviar depoimento.
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

    const { ext, kind } = await request.json()
    if (!ALLOWED.includes(kind)) {
      return NextResponse.json({ error: 'Tipo de mídia inválido' }, { status: 400 })
    }
    const safeExt = String(ext || 'bin').replace(/[^a-z0-9]/gi, '').slice(0, 5) || 'bin'

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    const path = `${user.tenantId}/testimonials/${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${safeExt}`

    const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path)
    if (error || !data) {
      console.error('Erro createSignedUploadUrl:', error)
      return NextResponse.json({ error: 'Falha ao preparar upload' }, { status: 500 })
    }

    const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(path)

    return NextResponse.json({
      bucket: BUCKET,
      path: data.path,
      token: data.token,
      publicUrl: pub.publicUrl,
    })
  } catch (e: any) {
    console.error('Erro upload-url depoimento:', e)
    return NextResponse.json({ error: 'Erro ao preparar upload' }, { status: 500 })
  }
}
