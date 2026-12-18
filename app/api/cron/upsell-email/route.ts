import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { sendUpsellMetodo21 } from '@/lib/services/email'

/**
 * DESATIVADO: a entrada deste cron foi removida do vercel.json enquanto o
 * Metodo 21 nao estiver cadastrado na plataforma de vendas. O codigo esta
 * pronto — para religar, basta devolver ao vercel.json:
 *   { "path": "/api/cron/upsell-email", "schedule": "0 * * * *" }
 * Antes de religar, confira se ha compras antigas sem upsellSentAt que
 * entrariam na janela de 24h-72h sem querer.
 */

export const dynamic = 'force-dynamic'

const CRON_SECRET = process.env.CRON_SECRET

// Produto da Oracao Profetica na OnProfit (todas as ofertas/bundles)
const PRODUTO_ORACAO = '4181'

// Atraso ate o envio do upsell: a aluna ja entrou na area de membros
const DELAY_HORAS = 24

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  if (CRON_SECRET && authHeader !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const now = new Date()
    const limiteSuperior = new Date(now.getTime() - DELAY_HORAS * 60 * 60 * 1000)
    // Janela de seguranca: nao reprocessa compras antigas se o cron ficar parado
    const limiteInferior = new Date(limiteSuperior.getTime() - 48 * 60 * 60 * 1000)

    const logs = await prisma.webhookLog.findMany({
      where: {
        platform: 'ONPROFIT',
        status: 'SUCCESS',
        upsellSentAt: null,
        errorMessage: null,
        userId: { not: null },
        processedAt: {
          gte: limiteInferior,
          lte: limiteSuperior,
        },
      },
      select: { id: true, userId: true, requestPayload: true },
    })

    if (logs.length === 0) {
      return NextResponse.json({ success: true, sent: 0 })
    }

    const usersSent = new Set<string>()
    let sent = 0
    let skipped = 0

    for (const log of logs) {
      if (!log.userId || usersSent.has(log.userId)) continue

      // Somente compradoras da Oracao Profetica
      const payload = log.requestPayload as any
      const productId = String(payload?.product?.id ?? '')

      if (productId !== PRODUTO_ORACAO) {
        // Marca para nao reavaliar esse log a cada minuto
        await prisma.webhookLog.update({
          where: { id: log.id },
          data: { upsellSentAt: now },
        })
        skipped++
        continue
      }

      const user = await prisma.user.findUnique({
        where: { id: log.userId },
        select: { id: true, email: true, name: true, emailOptIn: true },
      })

      if (!user || !user.emailOptIn) {
        await prisma.webhookLog.update({
          where: { id: log.id },
          data: { upsellSentAt: now },
        })
        skipped++
        continue
      }

      try {
        const result = await sendUpsellMetodo21({
          to: user.email,
          name: user.name || user.email.split('@')[0],
        })

        if (!result.success) throw new Error('Envio falhou')

        // Marca todos os logs dessa usuaria para nao duplicar o upsell
        await prisma.webhookLog.updateMany({
          where: { userId: user.id, upsellSentAt: null },
          data: { upsellSentAt: now },
        })

        usersSent.add(user.id)
        sent++
        console.log(`✅ Upsell Metodo 21 enviado para: ${user.email}`)
      } catch (err) {
        // Nao marca: tenta de novo no proximo ciclo, dentro da janela
        console.error(`❌ Erro ao enviar upsell para ${user.email}:`, err)
      }
    }

    return NextResponse.json({ success: true, sent, skipped })
  } catch (error: any) {
    console.error('❌ Erro no cron de upsell:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
