import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getCurrentUser } from '@/lib/actions/auth'

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { orderedIds } = await request.json()

    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return NextResponse.json({ error: 'Dados inválidos' }, { status: 400 })
    }

    // Garantir que todos os cursos pertencem ao tenant do admin
    const count = await prisma.course.count({
      where: { id: { in: orderedIds }, tenantId: user.tenantId },
    })

    if (count !== orderedIds.length) {
      return NextResponse.json({ error: 'Curso não encontrado' }, { status: 404 })
    }

    // Atualizar a ordem de cada curso
    await prisma.$transaction(
      orderedIds.map((id: string, index: number) =>
        prisma.course.update({
          where: { id },
          data: { order: index + 1 },
        })
      )
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Erro ao reordenar cursos:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
