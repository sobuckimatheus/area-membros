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
  const m = await prisma.message.findFirst({ where: { id, tenantId: user.tenantId }, select: { id: true } })
  if (m) await prisma.message.update({ where: { id: m.id }, data: { isDeleted: deleted } })
  revalidatePath('/admin/community')
}

async function hideMessage(formData: FormData) { 'use server'; await setDeleted(formData, true) }
async function restoreMessage(formData: FormData) { 'use server'; await setDeleted(formData, false) }

export default async function AdminCommunityPage() {
  const user = await requireAdmin()
  const rows = await prisma.message.findMany({
    where: { tenantId: user.tenantId },
    orderBy: { createdAt: 'desc' },
    take: 150,
    include: { author: { select: { name: true, email: true } } },
  })

  return (
    <div className="max-w-3xl">
      <div className="mb-8">
        <Link href="/admin/dashboard" className="mb-4 inline-flex items-center text-sm text-slate-600 hover:text-slate-900">
          <ArrowLeft className="mr-2 h-4 w-4" /> Voltar para Dashboard
        </Link>
        <h1 className="text-3xl font-bold text-slate-900">Comunidade — moderação</h1>
        <p className="mt-2 text-slate-600">Revise as mensagens do grupo. Você pode remover mensagens inadequadas e restaurar quando quiser.</p>
      </div>

      <p className="mb-3 text-sm text-slate-500">Últimas {rows.length} mensagens</p>
      <div className="space-y-3">
        {rows.map((m) => (
          <Card key={m.id} className={m.isDeleted ? 'opacity-60' : ''}>
            <CardContent className="flex items-start justify-between gap-3 p-3">
              <div className="min-w-0">
                <div className="mb-1 flex items-center gap-2 text-sm">
                  <span className="font-medium text-slate-900">{m.author.name || m.author.email}</span>
                  <span className="text-xs text-slate-400">{new Date(m.createdAt).toLocaleString('pt-BR')}</span>
                  {m.isDeleted && <span className="rounded bg-red-100 px-2 py-0.5 text-xs text-red-700">removida</span>}
                </div>
                {m.content && <p className="whitespace-pre-wrap break-words text-sm text-slate-700">{m.content}</p>}
                {m.imageUrl && <img src={m.imageUrl} alt="" className="mt-1 max-h-40 rounded-lg" />}
              </div>
              <div className="shrink-0">
                {m.isDeleted ? (
                  <form action={restoreMessage}>
                    <input type="hidden" name="id" value={m.id} />
                    <button type="submit" className="text-xs font-medium text-green-700 hover:underline">Restaurar</button>
                  </form>
                ) : (
                  <form action={hideMessage}>
                    <input type="hidden" name="id" value={m.id} />
                    <button type="submit" className="text-xs font-medium text-red-600 hover:underline">Remover</button>
                  </form>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
        {rows.length === 0 && <p className="text-sm text-slate-500">Nenhuma mensagem ainda.</p>}
      </div>
    </div>
  )
}
