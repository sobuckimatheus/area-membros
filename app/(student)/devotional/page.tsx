export const dynamic = 'force-dynamic'

import { getCurrentUser } from '@/lib/actions/auth'
import { redirect } from 'next/navigation'
import { getVerseOfTheDay, getStreak, hasCheckedInToday } from '@/lib/services/devotional'
import { isJardimMember, getJardimCourse } from '@/lib/services/community'
import { JardimLogo } from '@/components/jardim/logo'
import { CheckinButton } from './checkin-button'
import { Lock } from 'lucide-react'

export default async function DevotionalPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/auth/login')

  const member = await isJardimMember(user.id, user.tenantId)

  const hoje = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  }).format(new Date())

  // Exclusivo do Jardim — quem não é membro vê a prévia + convite.
  if (!member) {
    const jardim = await getJardimCourse(user.tenantId)
    const checkoutUrl = jardim?.checkoutUrl || (jardim ? `/course/${jardim.slug}` : '/courses')
    const isExternal = /^https?:\/\//.test(checkoutUrl)
    return (
      <div className="mx-auto max-w-2xl px-4 py-8 lg:py-12">
        <div className="mb-8 text-center">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-accent">Devocional do dia</p>
          <p className="mt-1 text-sm capitalize text-muted-foreground">{hoje}</p>
        </div>

        <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-8 text-center shadow-sm md:p-12">
          <JardimLogo className="mx-auto mb-6 h-10 w-10" />
          <p className="select-none font-serif text-2xl leading-relaxed text-primary blur-[6px] md:text-[28px]">
            “O versículo de hoje espera por você dentro do Jardim…”
          </p>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-card to-transparent" />
        </div>

        <div className="mt-4 rounded-3xl border border-border bg-card p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-primary">
            <Lock className="h-5 w-5" />
          </div>
          <h2 className="font-serif text-2xl text-primary">Devocional exclusivo do Jardim</h2>
          <p className="mx-auto mt-2 max-w-md text-muted-foreground">
            Um versículo novo a cada dia, para você reservar um momento com Deus e cultivar a sua fé —
            junto com todas as mulheres do Jardim.
          </p>
          <a
            href={checkoutUrl}
            {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            className="mt-6 inline-flex items-center justify-center rounded-lg bg-primary px-8 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            Quero fazer parte do Jardim
          </a>
        </div>
      </div>
    )
  }

  const [verse, streak, done] = await Promise.all([
    getVerseOfTheDay(user.tenantId),
    getStreak(user.id),
    hasCheckedInToday(user.id),
  ])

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
