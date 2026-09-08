import prisma from '@/lib/prisma'

/** Data de hoje (YYYY-MM-DD) no fuso America/Sao_Paulo. */
export function todaySP(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

function dateToDayNumber(dateStr: string): number {
  return Math.floor(new Date(`${dateStr}T12:00:00Z`).getTime() / 86_400_000)
}

function shiftDate(dateStr: string, deltaDays: number): string {
  const d = new Date(`${dateStr}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + deltaDays)
  return d.toISOString().slice(0, 10)
}

/** Versículo do dia — mesmo para todas, muda a cada dia (cicla a lista). */
export async function getVerseOfTheDay(tenantId: string) {
  const devotionals = await prisma.devotional.findMany({
    where: { tenantId, isActive: true },
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    select: { id: true, reference: true, text: true },
  })
  if (devotionals.length === 0) return null
  const index = dateToDayNumber(todaySP()) % devotionals.length
  return devotionals[index]
}

export async function hasCheckedInToday(userId: string): Promise<boolean> {
  const c = await prisma.devotionalCheckin.findUnique({
    where: { userId_date: { userId, date: todaySP() } },
    select: { id: true },
  })
  return !!c
}

/** Sequência de dias consecutivos (streak) terminando hoje ou ontem. */
export async function getStreak(userId: string): Promise<number> {
  const rows = await prisma.devotionalCheckin.findMany({
    where: { userId },
    orderBy: { date: 'desc' },
    take: 400,
    select: { date: true },
  })
  const done = new Set(rows.map(r => r.date))
  const today = todaySP()
  const yesterday = shiftDate(today, -1)

  let cursor: string
  if (done.has(today)) cursor = today
  else if (done.has(yesterday)) cursor = yesterday
  else return 0

  let streak = 0
  while (done.has(cursor)) {
    streak++
    cursor = shiftDate(cursor, -1)
  }
  return streak
}
