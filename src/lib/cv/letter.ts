import type { LayoutCheck } from '@/lib/cv/checks'

type LetterFields = {
  company: string | null
  position: string | null
  recipientName: string | null
  subject: string | null
  body: string
}

export const PLACEHOLDERS = [
  { token: '{entreprise}', field: 'company', label: "nom de l'entreprise" },
  { token: '{poste}', field: 'position', label: 'intitulé du poste' },
  { token: '{contact}', field: 'recipientName', label: 'nom du contact' },
] as const

export function fillPlaceholders(text: string, letter: LetterFields): string {
  return PLACEHOLDERS.reduce((out, p) => {
    const value = letter[p.field]
    return value ? out.replaceAll(p.token, value) : out
  }, text)
}

const ONE_PAGE = 3200

export function checkLetter(letter: LetterFields): LayoutCheck[] {
  const checks: LayoutCheck[] = []
  const warn = (message: string) => checks.push({ level: 'warning', message })
  const subject = fillPlaceholders(letter.subject ?? '', letter)
  const body = fillPlaceholders(letter.body, letter)

  if (!letter.company) warn('Aucune entreprise destinataire.')
  if (!letter.subject) warn('Aucun objet : il indique en une ligne le poste visé.')
  if (!letter.body.trim()) warn('Le corps de la lettre est vide.')
  for (const p of PLACEHOLDERS) {
    if (`${subject}\n${body}`.includes(p.token)) warn(`${p.token} n'est pas remplacé : renseigne le ${p.label}.`)
  }
  if (body.length > ONE_PAGE) warn('La lettre dépasse probablement une page : vise 3 à 4 paragraphes courts.')
  return checks
}

export function formatLetterDate(date: Date): string {
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

export function todayUtc(): Date {
  return new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`)
}
