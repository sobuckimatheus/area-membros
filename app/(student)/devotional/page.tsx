export const dynamic = 'force-dynamic'

import { getCurrentUser } from '@/lib/actions/auth'
import { redirect } from 'next/navigation'
import { getVerseOfTheDay, getStreak, hasCheckedInToday } from '@/lib/services/devotional'
import { JardimLogo } from '@/components/jardim/logo'
import { CheckinButton } from './checkin-button'

export default async function DevotionalPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/auth/login')

  const [verse, streak, done] = await Promise.all([
    getVerseOfTheDay(user.tenantId),
    getStreak(user.id),
    hasCheckedInToday(user.id),
  ])

  const hoje = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  }).format(new Date())

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 lg:py-12">
      <div className="mb-8 text-center">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-accent">Devocional do dia</p>
        <p className="mt-1 text-sm capitalize text-muted-foreground">{hoje}</p>
      </div>

      {verse ? (
        <div className="rounded-3xl border border-border bg-card p-8 text-center shadow-sm md:p-12">
          <JardimLogo className="mx-auto mb-6 h-10 w-10" />
          <p className="font-serif text-2xl leading-relaxed text-primary md:text-[28px] md:leading-relaxed">
            “{verse.text}”
          </p>
          <p className="mt-6 text-sm font-semibold uppercase tracking-wide text-accent">
            {verse.reference}
          </p>
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-border bg-card/60 p-10 text-center text-muted-foreground">
          Nenhum versículo cadastrado ainda.
        </div>
      )}

      <div className="mt-8">
        <CheckinButton initialStreak={streak} initialDone={done} />
      </div>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Reserve um momento com Deus hoje. Um versículo novo te espera a cada dia. 🌱
      </p>
    </div>
  )
}
