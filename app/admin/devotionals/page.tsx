export const dynamic = 'force-dynamic'

import { getCurrentUser } from '@/lib/actions/auth'
import prisma from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { SaveButton } from '@/components/admin/save-button'

async function requireAdmin() {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') redirect('/dashboard')
  return user
}

async function addDevotional(formData: FormData) {
  'use server'
  const user = await requireAdmin()
  const reference = (formData.get('reference') as string)?.trim()
  const text = (formData.get('text') as string)?.trim()
  if (!reference || !text) return
  const max = await prisma.devotional.aggregate({ where: { tenantId: user.tenantId }, _max: { order: true } })
  await prisma.devotional.create({
    data: { tenantId: user.tenantId, reference, text, order: (max._max.order || 0) + 1 },
  })
  revalidatePath('/admin/devotionals')
}

async function updateDevotional(formData: FormData) {
  'use server'
  const user = await requireAdmin()
  const id = formData.get('id') as string
  const reference = (formData.get('reference') as string)?.trim()
  const text = (formData.get('text') as string)?.trim()
  const isActive = formData.get('isActive') === 'on'
  const order = parseInt((formData.get('order') as string) || '0') || 0
  const dev = await prisma.devotional.findFirst({ where: { id, tenantId: user.tenantId }, select: { id: true } })
  if (!dev || !reference || !text) return
  await prisma.devotional.update({ where: { id: dev.id }, data: { reference, text, isActive, order } })
  revalidatePath('/admin/devotionals')
}

async function deleteDevotional(formData: FormData) {
  'use server'
  const user = await requireAdmin()
  const id = formData.get('id') as string
  const dev = await prisma.devotional.findFirst({ where: { id, tenantId: user.tenantId }, select: { id: true } })
  if (dev) await prisma.devotional.delete({ where: { id: dev.id } })
  revalidatePath('/admin/devotionals')
}

export default async function AdminDevotionalsPage() {
  const user = await requireAdmin()
  const devotionals = await prisma.devotional.findMany({
    where: { tenantId: user.tenantId },
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
  })

  return (
    <div className="max-w-3xl">
      <div className="mb-8">
        <Link href="/admin/dashboard" className="mb-4 inline-flex items-center text-sm text-slate-600 hover:text-slate-900">
          <ArrowLeft className="mr-2 h-4 w-4" /> Voltar para Dashboard
        </Link>
        <h1 className="text-3xl font-bold text-slate-900">Devocional</h1>
        <p className="mt-2 text-slate-600">
          Gerencie os versículos do dia. A cada dia, um versículo da lista é exibido para as alunas (na ordem definida).
        </p>
      </div>

      {/* Adicionar */}
      <Card className="mb-8">
        <CardHeader><CardTitle>Adicionar versículo</CardTitle></CardHeader>
        <CardContent>
          <form action={addDevotional} className="space-y-3">
            <div>
              <Label htmlFor="reference">Referência</Label>
              <Input id="reference" name="reference" placeholder="Ex: Provérbios 31:25" className="mt-1" required />
            </div>
            <div>
              <Label htmlFor="text">Versículo</Label>
              <textarea id="text" name="text" rows={3} required placeholder="Texto do versículo..." className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400" />
            </div>
            <Button type="submit">Adicionar</Button>
          </form>
        </CardContent>
      </Card>

      {/* Lista editável */}
      <h2 className="mb-3 text-lg font-semibold text-slate-900">{devotionals.length} versículos</h2>
      <div className="space-y-4">
        {devotionals.map((d) => (
          <Card key={d.id}>
            <CardContent className="p-4">
              <form action={updateDevotional} className="space-y-2">
                <input type="hidden" name="id" value={d.id} />
                <div className="flex gap-2">
                  <Input name="reference" defaultValue={d.reference} className="flex-1" />
                  <Input name="order" type="number" defaultValue={d.order} className="w-20" title="Ordem" />
                </div>
                <textarea name="text" rows={2} defaultValue={d.text} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400" />
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-sm text-slate-600">
                    <input type="checkbox" name="isActive" defaultChecked={d.isActive} className="h-4 w-4" /> Ativo
                  </label>
                  <SaveButton label="Salvar" size="sm" variant="outline" successMessage="Versículo salvo!" />
                </div>
              </form>
              <form action={deleteDevotional} className="mt-2 border-t border-slate-100 pt-2">
                <input type="hidden" name="id" value={d.id} />
                <button type="submit" className="text-xs text-red-600 hover:underline">Excluir versículo</button>
              </form>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
