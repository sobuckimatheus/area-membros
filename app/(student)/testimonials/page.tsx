export const dynamic = 'force-dynamic'

import { getCurrentUser } from '@/lib/actions/auth'
import { redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import { TestimonialCarousel } from './testimonial-carousel'
import { TestimonialForm } from './testimonial-form'

export type TestimonialItem = {
  id: string
  content: string
  imageUrl: string | null
  mediaUrl: string | null
  mediaType: 'NONE' | 'AUDIO' | 'VIDEO'
  createdAt: string
  author: { name: string; avatarUrl: string | null }
  mine: boolean
}

export default async function TestimonialsPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/auth/login')

  const rows = await prisma.testimonial.findMany({
    where: { tenantId: user.tenantId, isDeleted: false },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: { author: { select: { id: true, name: true, avatarUrl: true } } },
  })

  const items: TestimonialItem[] = rows.map((t: any) => ({
    id: t.id,
    content: t.content,
    imageUrl: t.imageUrl,
    mediaUrl: t.mediaUrl,
    mediaType: t.mediaType,
    createdAt: t.createdAt.toISOString(),
    author: t.isAnonymous
      ? { name: 'Anônima', avatarUrl: null }
      : { name: t.author.name || 'Membro do Jardim', avatarUrl: t.author.avatarUrl || null },
    mine: t.authorId === user.id,
  }))

  const canModerate = ['ADMIN', 'MODERATOR', 'INSTRUCTOR', 'SUPER_ADMIN'].includes(user.role)

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 lg:py-10">
      <div className="mb-6">
        <h1 className="font-serif text-3xl text-primary">Depoimentos</h1>
        <p className="mt-1 text-muted-foreground">Histórias e transformações das mulheres do Jardim</p>
      </div>

      {/* Carrossel (mais recentes primeiro) */}
      <TestimonialCarousel items={items} canModerate={canModerate} />

      {/* Formulário (enviar depoimento) */}
      <div className="mt-10">
        <h2 className="mb-3 font-serif text-xl text-primary">Deixe o seu depoimento</h2>
        <TestimonialForm />
      </div>
    </div>
  )
}
