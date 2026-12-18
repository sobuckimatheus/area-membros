/**
 * Liberacao gradual de conteudo (drip content).
 *
 * Cada aluna tem seu proprio "dia 1": a contagem parte da data de matricula,
 * nao de uma data fixa no calendario. Assim um desafio de 21 dias funciona
 * com entrada continua — quem compra hoje comeca hoje.
 */

/** Zera o horario para comparar dias de calendario, nao instantes. */
function startOfDay(date: Date): Date {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

/** Dias completos decorridos desde a matricula (0 = dia da matricula). */
export function daysSinceEnrollment(enrolledAt: Date, now: Date = new Date()): number {
  const diff = startOfDay(now).getTime() - startOfDay(enrolledAt).getTime()
  return Math.floor(diff / 86_400_000)
}

export interface ReleaseStatus {
  /** Conteudo visivel para essa aluna agora. */
  released: boolean
  /** Quantos dias faltam (0 se ja liberado). */
  daysRemaining: number
  /** Data em que libera (null se ja liberado ou sem regra). */
  availableOn: Date | null
}

/**
 * Resolve a liberacao de um modulo/aula para uma matricula especifica.
 *
 * - releaseAfterDays null ou <= 0 -> liberado de imediato
 * - sem matricula (visitante) -> trata como liberado: quem controla o acesso
 *   ao conteudo pago e a checagem de matricula, nao o drip
 */
export function getReleaseStatus(
  releaseAfterDays: number | null | undefined,
  enrolledAt: Date | null | undefined,
  now: Date = new Date()
): ReleaseStatus {
  if (!releaseAfterDays || releaseAfterDays <= 0 || !enrolledAt) {
    return { released: true, daysRemaining: 0, availableOn: null }
  }

  const elapsed = daysSinceEnrollment(enrolledAt, now)
  const remaining = releaseAfterDays - elapsed

  if (remaining <= 0) {
    return { released: true, daysRemaining: 0, availableOn: null }
  }

  const availableOn = startOfDay(enrolledAt)
  availableOn.setDate(availableOn.getDate() + releaseAfterDays)

  return { released: false, daysRemaining: remaining, availableOn }
}

/**
 * Texto curto para a aluna, ex.: "Disponivel amanha", "Disponivel em 5 dias".
 */
export function releaseLabel(status: ReleaseStatus): string {
  if (status.released) return ''
  if (status.daysRemaining === 1) return 'Disponível amanhã'
  return `Disponível em ${status.daysRemaining} dias`
}

/**
 * Uma aula so esta liberada se o modulo dela tambem estiver.
 * Evita que uma aula "dia 2" apareca dentro de um modulo que abre no dia 7.
 */
export function getEffectiveLessonStatus(
  moduleReleaseAfterDays: number | null | undefined,
  lessonReleaseAfterDays: number | null | undefined,
  enrolledAt: Date | null | undefined,
  now: Date = new Date()
): ReleaseStatus {
  const moduleStatus = getReleaseStatus(moduleReleaseAfterDays, enrolledAt, now)
  const lessonStatus = getReleaseStatus(lessonReleaseAfterDays, enrolledAt, now)

  // Vale o que liberar por ultimo
  if (!moduleStatus.released && !lessonStatus.released) {
    return moduleStatus.daysRemaining >= lessonStatus.daysRemaining ? moduleStatus : lessonStatus
  }
  if (!moduleStatus.released) return moduleStatus
  return lessonStatus
}
