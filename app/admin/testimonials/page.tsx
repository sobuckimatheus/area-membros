export const dynamic = 'force-dynamic'

import { getCurrentUser } from '@/lib/actions/auth'
import prisma from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { Card, CardContent } from '@/components/ui/card'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

async function requireAdmin() {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') redirect('/dashboard')
  return user
}

async function setDeleted(formData: FormData, deleted: boolean) {
  const user = await requireAdmin()
  const id = formData.get('id') as string
  const t = await prisma.testimonial.findFirst({ where: { id, tenantId: user.tenantId }, select: { id: true } })
  if (t) await prisma.testimonial.update({ where: { id: t.id }, data: { isDeleted: deleted } })
  revalidatePath('/admin/testimonials')
  revalidatePath('/testimonials')
}

async function hideTestimonial(formData: FormData) { 'use server'; await setDeleted(formData, true) }
async function restoreTestimonial(formData: FormData) { 'use server'; await setDeleted(formData, false) }

export default async function AdminTestimonialsPage() {
  const user = await requireAdmin()
  const rows = await prisma.testimonial.findMany({
    where: { tenantId: user.tenantId },
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: { author: { select: { name: true, email: true } } },
  })

  return (
    <div className="max-w-3xl">
      <div className="mb-8">
        <Link href="/admin/dashboard" className="mb-4 inline-flex items-center text-sm text-slate-600 hover:text-slate-900">
          <ArrowLeft className="mr-2 h-4 w-4" /> Voltar para Dashboard
        </Link>
        <h1 className="text-3xl font-bold text-slate-900">Depoimentos</h1>
        <p className="mt-2 text-slate-600">Revise os depoimentos. Você pode ocultar do carrossel e restaurar quando quiser.</p>
      </div>

      <p className="mb-3 text-sm text-slate-500">{rows.length} depoimentos</p>
      <div className="space-y-4">
        {rows.map((t) => (
          <Card key={t.id} className={t.isDeleted ? 'opacity-60' : ''}>
            <CardContent className="p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="text-sm">
                  <span className="font-medium text-slate-900">{t.author.name || t.author.email}</span>
                  {t.isAnonymous && <span className="ml-2 rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">anônima</span>}
                  {t.isDeleted && <span className="ml-2 rounded bg-red-100 px-2 py-0.5 text-xs text-red-700">oculto</span>}
                </div>
                <span className="text-xs text-slate-400">{new Date(t.createdAt).toLocaleString('pt-BR')}</span>
              </div>

              {t.content && <p className="whitespace-pre-wrap text-sm text-slate-700">{t.content}</p>}
              {t.imageUrl && <img src={t.imageUrl} alt="" className="mt-2 max-h-40 rounded-lg" />}
              {t.mediaType === 'AUDIO' && t.mediaUrl && <audio src={t.mediaUrl} controls className="mt-2 w-full max-w-sm" />}
              {t.mediaType === 'VIDEO' && t.mediaUrl && <video src={t.mediaUrl} controls className="mt-2 max-h-56 rounded-lg" />}

              <div className="mt-3 border-t border-slate-100 pt-2">
                {t.isDeleted ? (
                  <form action={restoreTestimonial}>
                    <input type="hidden" name="id" value={t.id} />
                    <button type="submit" className="text-xs font-medium text-green-700 hover:underline">Restaurar (mostrar no carrossel)</button>
                  </form>
                ) : (
                  <form action={hideTestimonial}>
                    <input type="hidden" name="id" value={t.id} />
                    <button type="submit" className="text-xs font-medium text-red-600 hover:underline">Ocultar do carrossel</button>
                  </form>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
        {rows.length === 0 && <p className="text-sm text-slate-500">Nenhum depoimento ainda.</p>}
      </div>
    </div>
  )
}
