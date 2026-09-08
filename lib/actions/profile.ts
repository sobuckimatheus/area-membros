'use server'

import prisma from '@/lib/prisma'
import { getCurrentUser } from '@/lib/actions/auth'
import { revalidatePath } from 'next/cache'

/** Atualiza o próprio perfil (nome e/ou foto). */
export async function updateProfile(input: { name?: string; avatarUrl?: string | null }): Promise<void> {
  const user = await getCurrentUser()
  if (!user) throw new Error('Não autenticado')

  const data: { name?: string | null; avatarUrl?: string | null } = {}
  if (typeof input.name === 'string') data.name = input.name.trim().slice(0, 80) || null
  if (input.avatarUrl !== undefined) data.avatarUrl = input.avatarUrl || null

  await prisma.user.update({ where: { id: user.id }, data })

  revalidatePath('/profile')
  revalidatePath('/community')
  revalidatePath('/testimonials')
}
