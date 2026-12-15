export const ACCEPTED_TYPES = {
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
} as const

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024

export type SectionId =
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'tools'
  | 'languages'
  | 'certifications'
  | 'projects'
  | 'interests'

export type DetectedSection = { id: SectionId; heading: string; text: string }

export type EntryDraft = {
  title: string
  subtitle: string | null
  startDate: string | null
  endDate: string | null
  isCurrent: boolean
  description: string | null
  bullets: string[]
}

export type ImportDraft = {
  header: string
  sections: DetectedSection[]
  fullName: string | null
  title: string | null
  email: string | null
  phone: string | null
  location: string | null
  links: string[]
  summary: string | null
  skills: string[]
  tools: string[]
  languages: string[]
  certifications: string[]
  interests: string[]
  experiences: EntryDraft[]
  educations: EntryDraft[]
}

export async function extractText(data: Uint8Array, mimeType: string): Promise<string> {
  const kind = ACCEPTED_TYPES[mimeType as keyof typeof ACCEPTED_TYPES]
  if (kind === 'pdf') {
    const { extractText: extractPdf, getDocumentProxy } = await import('unpdf')
    const pdf = await getDocumentProxy(new Uint8Array(data))
    const { text } = await extractPdf(pdf, { mergePages: true })
    return text
  }
  if (kind === 'docx') {
    const mammoth = await import('mammoth')
    const { value } = await mammoth.extractRawText({ buffer: Buffer.from(data) })
    return value
  }
  throw new Error(`Type de fichier non supporté : ${mimeType}`)
}

const HEADINGS: [SectionId, string[]][] = [
  ['experience', ['experiences professionnelles', 'experience professionnelle', 'experiences', 'experience', 'parcours professionnel', 'emplois', 'work experience', 'professional experience', 'employment']],
  ['education', ['formations', 'formation', 'diplomes', 'etudes', 'cursus', 'education']],
  ['tools', ['outils et logiciels', 'outils', 'logiciels', 'tools']],
  ['skills', ['competences techniques', 'competences cles', 'competences', 'savoir-faire', 'savoir faire', 'stack technique', 'technologies', 'skills', 'technical skills']],
  ['languages', ['langues', 'languages']],
  ['certifications', ['certifications', 'certification', 'certificats']],
  ['projects', ['projets personnels', 'projets', 'projects']],
  ['interests', ["centres d'interet", "centres d'interets", 'centres d interet', 'loisirs', 'interets', 'interests', 'hobbies']],
  ['summary', ['profil professionnel', 'profil', 'a propos', 'a propos de moi', 'resume', 'accroche', 'objectif', 'summary', 'about me', 'about']],
]

export function normalize(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

function headingOf(line: string): SectionId | null {
  if (line.length > 45) return null
  const key = normalize(line).replace(/[’]/g, "'").replace(/[:•\-–—|_*#.]/g, ' ').replace(/\s+/g, ' ').trim()
  for (const [id, words] of HEADINGS) {
    if (words.includes(key)) return id
  }
  return null
}

export function detectSections(text: string): { header: string; sections: DetectedSection[] } {
  const lines = text.replace(/\r/g, '').split('\n').map((l) => l.trim())
  const header: string[] = []
  const sections: DetectedSection[] = []
  let current: { id: SectionId; heading: string; lines: string[] } | null = null

  for (const line of lines) {
    const id = headingOf(line)
    if (id) {
      if (current) sections.push({ id: current.id, heading: current.heading, text: current.lines.join('\n').trim() })
      current = { id, heading: line, lines: [] }
    } else if (current) {
      current.lines.push(line)
    } else {
      header.push(line)
    }
  }
  if (current) sections.push({ id: current.id, heading: current.heading, text: current.lines.join('\n').trim() })

  return { header: header.join('\n').trim(), sections }
}

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/
const PHONE = /(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}/
const URL = /\b(?:https?:\/\/|www\.)[^\s,;)]+|\b(?:linkedin\.com|github\.com|gitlab\.com)\/[^\s,;)]+/gi
const BULLET = /^[•\-–—*▪●◦·>]\s*/
const CURRENT = /\b(present|aujourd'?hui|actuel(?:lement)?|en cours|current|now)\b/

const MONTHS: Record<string, number> = {
  jan: 1, janv: 1, janvier: 1, january: 1,
  fev: 2, fevr: 2, fevrier: 2, feb: 2, february: 2,
  mar: 3, mars: 3, march: 3,
  avr: 4, avril: 4, apr: 4, april: 4,
  mai: 5, may: 5,
  juin: 6, jun: 6, june: 6,
  juil: 7, juillet: 7, jul: 7, july: 7,
  aou: 8, aout: 8, aug: 8, august: 8,
  sep: 9, sept: 9, septembre: 9, september: 9,
  oct: 10, octobre: 10, october: 10,
  nov: 11, novembre: 11, november: 11,
  dec: 12, decembre: 12, december: 12,
}

const DATE_TOKEN = /(\d{1,2})[/.-]((?:19|20)\d{2})|([a-z]{3,9})\.?\s+((?:19|20)\d{2})|\b((?:19|20)\d{2})\b/g

function findDates(line: string): string[] {
  const dates: string[] = []
  for (const m of normalize(line).matchAll(DATE_TOKEN)) {
    if (m[1]) dates.push(`${m[2]}-${m[1].padStart(2, '0')}`)
    else if (m[3]) {
      const month = MONTHS[m[3]]
      dates.push(month ? `${m[4]}-${String(month).padStart(2, '0')}` : `${m[4]}-01`)
    } else dates.push(`${m[5]}-01`)
  }
  return dates
}

function stripDates(line: string): string {
  return line
    .replace(/(?:^|\s)(?:de|du|depuis|from|since|à|a|to)\s+(?=\d|[A-Za-zÀ-ÿ]{3,9}\.?\s+(?:19|20)\d{2}|présent|aujourd)/gi, ' ')
    .replace(/(\d{1,2})[/.-]((?:19|20)\d{2})/g, ' ')
    .replace(/\b[A-Za-zÀ-ÿ]{3,9}\.?\s+(?:19|20)\d{2}\b/g, (m) => (MONTHS[normalize(m.split(/[\s.]/)[0])] ? ' ' : m))
    .replace(/\b(?:19|20)\d{2}\b/g, ' ')
    .replace(/\b(?:présent|present|aujourd'?hui|actuellement|actuel|en cours|current|now)\b/gi, ' ')
    .replace(/[()]/g, ' ')
    .replace(/\s*[–—-]\s*(?=[–—-]|\s*$)/g, ' ')
    .replace(/^[\s|,–—-]+|[\s|,–—-]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

function splitTitle(line: string): [string, string | null] {
  const m = line.match(/^(.+?)\s+(?:[—–|@]|-\s|chez\s|at\s)\s*(.+)$/i)
  return m ? [m[1].trim(), m[2].trim()] : [line, null]
}

export function parseEntries(text: string): EntryDraft[] {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
  if (lines.length === 0) return []

  const dateLines = lines.map((l, i) => (findDates(l).length > 0 && l.length < 120 ? i : -1)).filter((i) => i >= 0)
  if (dateLines.length === 0) {
    return [{ title: lines[0], subtitle: null, startDate: null, endDate: null, isCurrent: false, description: lines.slice(1).join('\n') || null, bullets: [] }]
  }

  const starts: number[] = []
  let floor = 0
  let lastDate = -2
  for (const d of dateLines) {
    if (d - lastDate <= 1 && stripDates(lines[d]).length < 3) {
      lastDate = d
      continue
    }
    let s = d
    while (s - 1 >= floor && d - (s - 1) <= 2) {
      const prev = lines[s - 1]
      if (findDates(prev).length > 0 || BULLET.test(prev) || prev.length > 70 || /[.;]$/.test(prev)) break
      s--
    }
    starts.push(s)
    floor = d + 1
    lastDate = d
  }
  starts[0] = 0

  return starts.map((start, idx) => {
    const block = lines.slice(start, starts[idx + 1] ?? lines.length)
    const dateIdx = block.findIndex((l) => findDates(l).length > 0)
    const dateLine = block[dateIdx] ?? ''
    const dates = findDates(dateLine)
    const isCurrent = CURRENT.test(normalize(dateLine))

    const headLines = block.slice(0, dateIdx + 1).map(stripDates).filter(Boolean)
    const body = block.slice(dateIdx + 1)
    const [title, inlineSubtitle] = splitTitle(headLines[0] ?? 'À compléter')
    const subtitle = inlineSubtitle ?? headLines[1] ?? null
    const extraHead = headLines.slice(inlineSubtitle ? 1 : 2)

    const bullets = body.filter((l) => BULLET.test(l)).map((l) => l.replace(BULLET, ''))
    const prose = [...extraHead, ...body.filter((l) => !BULLET.test(l))]

    return {
      title,
      subtitle,
      startDate: dates[0] ?? null,
      endDate: isCurrent ? null : (dates[1] ?? null),
      isCurrent,
      description: prose.join('\n') || null,
      bullets,
    }
  })
}

function splitItems(text: string): string[] {
  const items = text
    .split(/\n|[,;|•·▪●]|\s[–—-]\s/)
    .map((s) => s.replace(BULLET, '').replace(/^[^:]{1,30}:\s*(?=\S)/, '').trim())
    .filter((s) => s.length >= 2 && s.length <= 50)
  return [...new Set(items)]
}

const LEVEL = /\b(a1|a2|b1|b2|c1|c2|natif|native|maternelle|bilingue|courant|fluent|intermediaire|notions|professionnel|scolaire)\b/

function parseLanguages(text: string): string[] {
  return text
    .split(/\n|[,;|•·]/)
    .map((s) => s.replace(BULLET, '').trim())
    .filter((s) => s.length >= 2 && s.length <= 60)
    .map((s) => {
      const level = normalize(s).match(LEVEL)?.[0]
      if (!level) return s
      const name = s.split(/[:(\-–—]/)[0].trim()
      return `${name} : ${s.slice(name.length).replace(/^[\s:(\-–—]+|\)\s*$/g, '').trim()}`
    })
}

export function buildDraft(text: string): ImportDraft {
  const { header, sections } = detectSections(text)
  const textOf = (id: SectionId) => sections.filter((s) => s.id === id).map((s) => s.text).join('\n')

  const headerLines = header.split('\n').map((l) => l.trim()).filter(Boolean)
  const isContact = (l: string) => EMAIL.test(l) || PHONE.test(l) || new RegExp(URL.source, 'i').test(l)
  const textual = headerLines.filter((l) => !isContact(l) && !/\d{5}/.test(l))
  const nameLine = textual.find((l) => l.split(/\s+/).length <= 5 && !/\d/.test(l)) ?? null
  const titleLine = textual.find((l) => l !== nameLine && l.length <= 90) ?? null
  const locationLine = headerLines.find((l) => /\b\d{5}\b/.test(l) && !EMAIL.test(l)) ?? null

  const summaryText = textOf('summary')
  const leftoverHeader = textual.filter((l) => l !== nameLine && l !== titleLine && l.length > 90).join('\n')

  return {
    header,
    sections,
    fullName: nameLine,
    title: titleLine,
    email: text.match(EMAIL)?.[0] ?? null,
    phone: text.match(PHONE)?.[0] ?? null,
    location: locationLine?.replace(PHONE, '').replace(/^[\s|,·-]+|[\s|,·-]+$/g, '') ?? null,
    links: [...new Set(text.match(URL) ?? [])],
    summary: summaryText || leftoverHeader || null,
    skills: splitItems(textOf('skills')),
    tools: splitItems(textOf('tools')),
    languages: parseLanguages(textOf('languages')),
    certifications: textOf('certifications').split('\n').map((l) => l.replace(BULLET, '').trim()).filter(Boolean),
    interests: splitItems(textOf('interests')),
    experiences: parseEntries(textOf('experience')),
    educations: parseEntries(textOf('education')),
  }
}
