'use server'

import prisma from '@/lib/prisma'
import { getCurrentUser } from '@/lib/actions/auth'
import { revalidatePath } from 'next/cache'

const MOD_ROLES = ['ADMIN', 'MODERATOR', 'INSTRUCTOR', 'SUPER_ADMIN']
const MAX_CONTENT = 3000

/** Cria um depoimento (texto + imagem/mídia opcionais). Aparece na hora. */
export async function createTestimonial(input: {
  content: string
  imageUrl?: string | null
  mediaUrl?: string | null
  mediaType?: 'NONE' | 'AUDIO' | 'VIDEO'
  isAnonymous?: boolean
}): Promise<void> {
  const user = await getCurrentUser()
  if (!user) throw new Error('Não autenticado')

  const content = (input.content?.trim() || '').slice(0, MAX_CONTENT)
  const imageUrl = input.imageUrl || null
  const mediaUrl = input.mediaUrl || null
  const mediaType = mediaUrl ? (input.mediaType === 'VIDEO' ? 'VIDEO' : 'AUDIO') : 'NONE'

  if (!content && !imageUrl && !mediaUrl) {
    throw new Error('Escreva algo ou adicione uma imagem/áudio/vídeo')
  }

  // Anti-spam simples: no máx. 1 depoimento a cada 20s por pessoa
  const recent = await prisma.testimonial.count({
    where: { authorId: user.id, createdAt: { gte: new Date(Date.now() - 20_000) } },
  })
  if (recent >= 1) throw new Error('Aguarde um instante antes de enviar outro depoimento.')

  await prisma.testimonial.create({
    data: {
      tenantId: user.tenantId,
      authorId: user.id,
      content,
      imageUrl,
      mediaUrl,
      mediaType,
      isAnonymous: !!input.isAnonymous,
    },
  })

  revalidatePath('/testimonials')
}

/** Exclui (soft-delete) um depoimento. Autora exclui o próprio; moderação exclui qualquer um. */
export async function deleteTestimonial(id: string): Promise<void> {
  const user = await getCurrentUser()
  if (!user) throw new Error('Não autenticado')

  const t = await prisma.testimonial.findFirst({
    where: { id, tenantId: user.tenantId },
    select: { id: true, authorId: true },
  })
  if (!t) throw new Error('Depoimento não encontrado')

  if (t.authorId !== user.id && !MOD_ROLES.includes(user.role)) {
    throw new Error('Sem permissão para excluir este depoimento')
  }

  await prisma.testimonial.update({ where: { id: t.id }, data: { isDeleted: true } })
  revalidatePath('/testimonials')
}
