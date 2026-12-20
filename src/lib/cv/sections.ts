import { SKILL_CATEGORIES, formatPeriod, toMonth } from '@/lib/cv/format'
import { experienceMarkdown } from '@/lib/cv/markdown'

export type FieldType = 'text' | 'textarea' | 'markdown' | 'month' | 'lines' | 'tags' | 'checkbox' | 'select' | 'url'

export type FieldSpec = {
  name: string
  label: string
  type: FieldType
  required?: boolean
  options?: { value: string; label: string }[]
  placeholder?: string
  wide?: boolean
}

export type SectionKind = 'experience' | 'education' | 'skill' | 'language' | 'certification' | 'project' | 'link'

export type SectionItem = { id: string } & Record<string, unknown>

type SectionSpec = {
  title: string
  addLabel: string
  fields: FieldSpec[]
  summary: (item: SectionItem) => { title: string; subtitle?: string }
  prepare?: (item: SectionItem) => SectionItem
  clear?: Record<string, unknown>
}

const LANGUAGE_LEVELS = ['Langue maternelle', 'C2', 'C1', 'B2', 'B1', 'A2', 'A1'].map((v) => ({ value: v, label: v }))

const str = (v: unknown) => (typeof v === 'string' ? v : '')
const month = (v: unknown) => (v instanceof Date ? toMonth(v) : typeof v === 'string' ? v : null)
const join = (...parts: unknown[]) => parts.map(str).filter(Boolean).join(' · ')

export const SECTIONS: Record<SectionKind, SectionSpec> = {
  experience: {
    title: 'Expériences',
    addLabel: 'Ajouter une expérience',
    fields: [
      { name: 'position', label: 'Intitulé du poste', type: 'text', required: true },
      { name: 'company', label: 'Entreprise', type: 'text' },
      { name: 'industry', label: "Secteur d'activité", type: 'text' },
      { name: 'location', label: 'Localisation', type: 'text' },
      { name: 'startDate', label: 'Début', type: 'month' },
      { name: 'endDate', label: 'Fin', type: 'month' },
      { name: 'isCurrent', label: 'Poste actuellement occupé', type: 'checkbox', wide: true },
      {
        name: 'description',
        label: 'Détail du poste',
        type: 'markdown',
        wide: true,
        placeholder: 'Contexte du poste…\n\n### Missions\n- Conception de…\n  - détail imbriqué\n\n### Réalisations\n- **Résultat chiffré**…',
      },
      { name: 'skills', label: 'Compétences mobilisées (séparées par virgule)', type: 'tags', wide: true },
    ],
    prepare: (i) => ({ ...i, description: experienceMarkdown(i as Parameters<typeof experienceMarkdown>[0]) }),
    clear: { missions: [], achievements: [] },
    summary: (i) => ({
      title: str(i.position),
      subtitle: join(i.company, formatPeriod(month(i.startDate), month(i.endDate), i.isCurrent === true)),
    }),
  },
  education: {
    title: 'Formations',
    addLabel: 'Ajouter une formation',
    fields: [
      { name: 'title', label: 'Intitulé de la formation', type: 'text', required: true },
      { name: 'institution', label: 'Établissement', type: 'text' },
      { name: 'degree', label: 'Diplôme obtenu', type: 'text' },
      { name: 'level', label: "Niveau d'études", type: 'text', placeholder: 'ex : Bac+5' },
      { name: 'startDate', label: 'Début', type: 'month' },
      { name: 'endDate', label: 'Fin', type: 'month' },
      { name: 'description', label: 'Description complémentaire', type: 'textarea', wide: true },
    ],
    summary: (i) => ({
      title: str(i.title),
      subtitle: join(i.institution, formatPeriod(month(i.startDate), month(i.endDate))),
    }),
  },
  skill: {
    title: 'Compétences',
    addLabel: 'Ajouter une compétence',
    fields: [
      { name: 'name', label: 'Nom', type: 'text', required: true },
      {
        name: 'category',
        label: 'Catégorie',
        type: 'select',
        options: SKILL_CATEGORIES.map((c) => ({ value: c.id, label: c.label })),
      },
      { name: 'level', label: 'Niveau de maîtrise', type: 'text', placeholder: 'ex : Avancé' },
      { name: 'description', label: 'Description', type: 'text' },
    ],
    summary: (i) => ({
      title: str(i.name),
      subtitle: join(SKILL_CATEGORIES.find((c) => c.id === i.category)?.label, i.level),
    }),
  },
  language: {
    title: 'Langues',
    addLabel: 'Ajouter une langue',
    fields: [
      { name: 'name', label: 'Langue', type: 'text', required: true },
      { name: 'level', label: 'Niveau', type: 'select', options: LANGUAGE_LEVELS },
    ],
    summary: (i) => ({ title: str(i.name), subtitle: str(i.level) }),
  },
  certification: {
    title: 'Certifications',
    addLabel: 'Ajouter une certification',
    fields: [
      { name: 'name', label: 'Nom', type: 'text', required: true },
      { name: 'organization', label: 'Organisme', type: 'text' },
      { name: 'issueDate', label: "Date d'obtention", type: 'month' },
      { name: 'expirationDate', label: "Date d'expiration", type: 'month' },
      { name: 'credentialUrl', label: 'Lien de vérification', type: 'url', wide: true },
    ],
    summary: (i) => ({ title: str(i.name), subtitle: join(i.organization, formatPeriod(month(i.issueDate), null)) }),
  },
  project: {
    title: 'Projets',
    addLabel: 'Ajouter un projet',
    fields: [
      { name: 'name', label: 'Nom', type: 'text', required: true },
      { name: 'url', label: 'Lien', type: 'url' },
      { name: 'startDate', label: 'Début', type: 'month' },
      { name: 'endDate', label: 'Fin', type: 'month' },
      { name: 'description', label: 'Description', type: 'textarea', wide: true },
      { name: 'technologies', label: 'Technologies (séparées par virgule)', type: 'tags', wide: true },
    ],
    summary: (i) => ({ title: str(i.name), subtitle: formatPeriod(month(i.startDate), month(i.endDate)) }),
  },
  link: {
    title: 'Liens (portfolio, réseaux…)',
    addLabel: 'Ajouter un lien',
    fields: [
      { name: 'label', label: 'Libellé', type: 'text', required: true, placeholder: 'ex : GitHub' },
      { name: 'url', label: 'URL', type: 'url', required: true },
    ],
    summary: (i) => ({ title: str(i.label), subtitle: str(i.url) }),
  },
}

export function isSectionKind(value: unknown): value is SectionKind {
  return typeof value === 'string' && value in SECTIONS
}
