'use server'

import prisma from '@/lib/prisma'
import { getCurrentUser } from '@/lib/actions/auth'
import { todaySP, getStreak } from '@/lib/services/devotional'
import { isJardimMember } from '@/lib/services/community'
import { revalidatePath } from 'next/cache'

/** Marca "fiz meu devocional hoje" e retorna a sequência atualizada. */
export async function checkinDevotional(): Promise<{ streak: number; done: boolean }> {
  const user = await getCurrentUser()
  if (!user) throw new Error('Não autenticado')

  const member = await isJardimMember(user.id, user.tenantId)
  if (!member) throw new Error('Devocional exclusivo do Jardim')

  const date = todaySP()
  await prisma.devotionalCheckin.upsert({
    where: { userId_date: { userId: user.id, date } },
    create: { userId: user.id, date },
    update: {},
  })

  const streak = await getStreak(user.id)
  revalidatePath('/devotional')
  return { streak, done: true }
}
