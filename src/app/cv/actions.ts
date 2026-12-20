'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { getFullProfile, getProfile, buildCvContent } from '@/lib/cv/profile'
import { ACCENTS, FONTS, TEMPLATES, fromMonth, toMonth, type CvContent } from '@/lib/cv/format'
import { SECTIONS, isSectionKind, type SectionKind } from '@/lib/cv/sections'
import { CONTENT_KEYS, contentList, readContent } from '@/lib/cv/version-content'
import { experienceMarkdown } from '@/lib/cv/markdown'
import type { CvSkillCategory, CvVersionStatus, Prisma } from '@/generated/prisma/client'

export type ActionState = { ok: boolean; error?: string; at?: number } | null

type Row = Record<string, unknown> & { id: string; profileId: string; order: number }
type Delegate = {
  create(args: { data: Record<string, unknown> }): Promise<unknown>
  update(args: { where: { id: string }; data: Record<string, unknown> }): Promise<unknown>
  delete(args: { where: { id: string } }): Promise<unknown>
  findUnique(args: { where: { id: string } }): Promise<Row | null>
  findMany(args: { where: { profileId: string }; orderBy: object[] }): Promise<Row[]>
}

function delegate(kind: SectionKind): Delegate {
  const map = {
    experience: prisma.cvExperience,
    education: prisma.cvEducation,
    skill: prisma.cvSkill,
    language: prisma.cvLanguage,
    certification: prisma.cvCertification,
    project: prisma.cvProject,
    link: prisma.cvLink,
  }
  return map[kind] as unknown as Delegate
}

async function requireUser() {
  const session = await auth()
  if (!session?.user) throw new Error('Non autorisé')
}

function done() {
  revalidatePath('/cv', 'layout')
}

const text = (fd: FormData, name: string) => {
  const v = fd.get(name)
  return typeof v === 'string' && v.trim() ? v.trim() : null
}
const lines = (fd: FormData, name: string) =>
  (text(fd, name) ?? '').split('\n').map((s) => s.trim()).filter(Boolean)
const tags = (fd: FormData, name: string) =>
  (text(fd, name) ?? '').split(',').map((s) => s.trim()).filter(Boolean)

async function updateContent(versionId: string, change: (content: CvContent) => void) {
  const version = await prisma.cvVersion.findUniqueOrThrow({ where: { id: versionId }, select: { contentSnapshot: true } })
  const content = readContent(version.contentSnapshot)
  change(content)
  await prisma.cvVersion.update({
    where: { id: versionId },
    data: { contentSnapshot: content as unknown as Prisma.InputJsonValue },
  })
  done()
}

export async function saveProfile(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser()
  const data = {
    fullName: text(fd, 'fullName') ?? '',
    email: text(fd, 'email'),
    phone: text(fd, 'phone'),
    location: text(fd, 'location'),
    title: text(fd, 'title'),
    summary: text(fd, 'summary'),
    interests: tags(fd, 'interests'),
  }

  const versionId = text(fd, 'versionId')
  if (versionId) {
    await updateContent(versionId, (c) => {
      c.personal = { fullName: data.fullName, email: data.email, phone: data.phone, location: data.location }
      c.title = data.title
      c.summary = data.summary
      c.interests = data.interests
    })
    return { ok: true, at: Date.now() }
  }

  const { id } = await getProfile()
  await prisma.cvProfile.update({ where: { id }, data })
  done()
  return { ok: true, at: Date.now() }
}

function parseItem(kind: SectionKind, fd: FormData): { data: Record<string, unknown> } | { error: string } {
  const data: Record<string, unknown> = {}
  for (const field of SECTIONS[kind].fields) {
    switch (field.type) {
      case 'month':
        data[field.name] = fromMonth(text(fd, field.name))
        break
      case 'lines':
        data[field.name] = lines(fd, field.name)
        break
      case 'tags':
        data[field.name] = tags(fd, field.name)
        break
      case 'checkbox':
        data[field.name] = fd.get(field.name) === 'on'
        break
      default:
        data[field.name] = text(fd, field.name)
    }
    if (field.required && !data[field.name]) return { error: `« ${field.label} » est obligatoire` }
  }
  if (data.isCurrent === true) data.endDate = null
  if (kind === 'skill' && !data.category) data.category = 'TECHNICAL'
  return { data: { ...data, ...SECTIONS[kind].clear } }
}

export async function saveItem(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser()
  const kind = fd.get('kind')
  if (!isSectionKind(kind)) return { ok: false, error: 'Section inconnue' }
  const parsed = parseItem(kind, fd)
  if ('error' in parsed) return { ok: false, error: parsed.error }
  const { data } = parsed

  const id = text(fd, 'id')
  const versionId = text(fd, 'versionId')
  if (versionId) {
    const item = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v instanceof Date ? toMonth(v) : v]))
    await updateContent(versionId, (c) => {
      const list = contentList(c, kind)
      const index = id === null ? -1 : Number(id)
      if (index >= 0 && index < list.length) list[index] = item
      else list.push(item)
    })
    return { ok: true, at: Date.now() }
  }

  const db = delegate(kind)
  if (id) {
    await db.update({ where: { id }, data })
  } else {
    const profile = await getProfile()
    const existing = await db.findMany({ where: { profileId: profile.id }, orderBy: [{ order: 'asc' }] })
    const order = existing.reduce((max, r) => Math.max(max, r.order + 1), 0)
    await db.create({ data: { ...data, profileId: profile.id, order } })
  }
  done()
  return { ok: true, at: Date.now() }
}

export async function deleteItem(kind: SectionKind, id: string) {
  await requireUser()
  await delegate(kind).delete({ where: { id } })
  done()
}

export async function duplicateItem(kind: SectionKind, id: string) {
  await requireUser()
  const db = delegate(kind)
  const item = await db.findUnique({ where: { id } })
  if (!item) return
  const { profileId, order, ...rest } = item as Partial<Row> & { profileId: string; order: number }
  delete rest.id
  const siblings = await db.findMany({ where: { profileId }, orderBy: [{ order: 'asc' }, { id: 'asc' }] })
  for (const s of siblings) if (s.order > order) await db.update({ where: { id: s.id }, data: { order: s.order + 1 } })
  await db.create({ data: { ...rest, profileId, order: order + 1 } })
  done()
}

export async function moveItem(kind: SectionKind, id: string, direction: -1 | 1) {
  await requireUser()
  const db = delegate(kind)
  const profile = await getProfile()
  const items = await db.findMany({ where: { profileId: profile.id }, orderBy: [{ order: 'asc' }, { id: 'asc' }] })
  const index = items.findIndex((i) => i.id === id)
  const target = index + direction
  if (index < 0 || target < 0 || target >= items.length) return
  ;[items[index], items[target]] = [items[target], items[index]]
  for (const [order, item] of items.entries()) {
    if (item.order !== order) await db.update({ where: { id: item.id }, data: { order } })
  }
  done()
}

export async function deleteVersionItem(versionId: string, kind: SectionKind, index: number) {
  await requireUser()
  await updateContent(versionId, (c) => {
    contentList(c, kind).splice(index, 1)
  })
}

export async function duplicateVersionItem(versionId: string, kind: SectionKind, index: number) {
  await requireUser()
  await updateContent(versionId, (c) => {
    const list = contentList(c, kind)
    if (list[index]) list.splice(index + 1, 0, structuredClone(list[index]))
  })
}

export async function moveVersionItem(versionId: string, kind: SectionKind, index: number, direction: -1 | 1) {
  await requireUser()
  await updateContent(versionId, (c) => {
    const list = contentList(c, kind)
    const target = index + direction
    if (index < 0 || target < 0 || target >= list.length) return
    ;[list[index], list[target]] = [list[target], list[index]]
  })
}

export async function saveStyle(fd: FormData) {
  await requireUser()
  const templateId = text(fd, 'templateId')
  const accentColor = text(fd, 'accentColor')
  const fontFamily = text(fd, 'fontFamily')
  const { id } = await getProfile()
  await prisma.cvProfile.update({
    where: { id },
    data: {
      ...(TEMPLATES.some((t) => t.id === templateId) && { templateId: templateId! }),
      ...(accentColor && /^#[0-9a-f]{6}$/i.test(accentColor) && { accentColor }),
      ...(FONTS.some((f) => f.id === fontFamily) && { fontFamily: fontFamily! }),
    },
  })
  done()
}

export async function createVersion(fd: FormData) {
  await requireUser()
  const profile = await getFullProfile()
  const selected = (kind: SectionKind) => new Set(fd.getAll(`include-${kind}`).map(String))
  const keep = <T extends { id: string }>(kind: SectionKind, items: T[]) =>
    fd.get('selection') ? items.filter((item) => selected(kind).has(item.id)) : items

  const chosen = { ...profile }
  for (const kind of Object.keys(CONTENT_KEYS) as SectionKind[]) {
    const key = CONTENT_KEYS[kind]
    ;(chosen as Record<string, unknown>)[key] = keep(kind, profile[key] as { id: string }[])
  }

  const version = await prisma.cvVersion.create({
    data: {
      name: text(fd, 'name') ?? `CV du ${new Date().toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' })}`,
      profileId: profile.id,
      contentSnapshot: buildCvContent(chosen),
      templateId: profile.templateId,
      accentColor: profile.accentColor,
      fontFamily: profile.fontFamily,
      creationMethod: 'MANUAL',
    },
  })
  done()
  redirect(`/cv/versions/${version.id}`)
}

const STATUSES: CvVersionStatus[] = ['DRAFT', 'IN_PROGRESS', 'VALIDATED', 'EXPORTED', 'ARCHIVED']

export async function updateVersion(id: string, fd: FormData) {
  await requireUser()
  const status = text(fd, 'status') as CvVersionStatus | null
  const templateId = text(fd, 'templateId')
  const accentColor = text(fd, 'accentColor')
  const fontFamily = text(fd, 'fontFamily')
  await prisma.cvVersion.update({
    where: { id },
    data: {
      ...(text(fd, 'name') && { name: text(fd, 'name')! }),
      ...(status && STATUSES.includes(status) && { status }),
      ...(TEMPLATES.some((t) => t.id === templateId) && { templateId: templateId! }),
      ...(accentColor && (ACCENTS as readonly string[]).includes(accentColor) && { accentColor }),
      ...(FONTS.some((f) => f.id === fontFamily) && { fontFamily: fontFamily! }),
    },
  })
  done()
}

export async function duplicateVersion(id: string) {
  await requireUser()
  const v = await prisma.cvVersion.findUniqueOrThrow({ where: { id } })
  const copy = await prisma.cvVersion.create({
    data: {
      name: `${v.name} (copie)`,
      profileId: v.profileId,
      jobId: v.jobId,
      contentSnapshot: v.contentSnapshot ?? {},
      templateId: v.templateId,
      accentColor: v.accentColor,
      fontFamily: v.fontFamily,
      language: v.language,
      creationMethod: v.creationMethod,
    },
  })
  done()
  redirect(`/cv/versions/${copy.id}`)
}

export async function deleteVersion(id: string) {
  await requireUser()
  await prisma.cvVersion.delete({ where: { id } })
  done()
  redirect('/cv')
}

export async function deleteDocument(id: string) {
  await requireUser()
  await prisma.cvDocument.delete({ where: { id } })
  done()
}

const PROFILE_FIELDS = ['fullName', 'email', 'phone', 'location', 'title', 'summary'] as const

export async function applyImport(documentId: string, fd: FormData) {
  await requireUser()
  const doc = await prisma.cvDocument.findUniqueOrThrow({ where: { id: documentId } })
  const profile = await getFullProfile()

  const profileData: Record<string, unknown> = {}
  for (const field of PROFILE_FIELDS) {
    if (fd.get(`apply_${field}`) === 'on') profileData[field] = text(fd, field) ?? (field === 'fullName' ? '' : null)
  }
  if (fd.get('apply_interests') === 'on') {
    profileData.interests = [...new Set([...profile.interests, ...tags(fd, 'interests')])]
  }

  const nextOrder = (rows: { order: number }[]) => rows.reduce((m, r) => Math.max(m, r.order + 1), 0)
  const known = (rows: { name: string }[]) => new Set(rows.map((r) => r.name.toLowerCase()))

  const skillRows = (field: string, category: CvSkillCategory, start: number, seen: Set<string>) =>
    lines(fd, field)
      .filter((name) => {
        const key = name.toLowerCase()
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
      .map((name, i) => ({ profileId: profile.id, name, category, order: start + i }))

  const seenSkills = known(profile.skills)
  const skills = skillRows('skills', 'TECHNICAL', nextOrder(profile.skills), seenSkills)
  const tools = skillRows('tools', 'TOOL', nextOrder(profile.skills) + skills.length, seenSkills)

  const seenLanguages = known(profile.languages)
  const languages = lines(fd, 'languages')
    .map((line) => {
      const [name, ...level] = line.split(':')
      return { name: name.trim(), level: level.join(':').trim() || null }
    })
    .filter((l) => l.name && !seenLanguages.has(l.name.toLowerCase()))
    .map((l, i) => ({ ...l, profileId: profile.id, order: nextOrder(profile.languages) + i }))

  const seenCerts = known(profile.certifications)
  const certifications = lines(fd, 'certifications')
    .filter((name) => !seenCerts.has(name.toLowerCase()))
    .map((name, i) => ({ profileId: profile.id, name, order: nextOrder(profile.certifications) + i }))

  const seenUrls = new Set(profile.links.map((l) => l.url))
  const links = lines(fd, 'links')
    .map((raw) => (/^https?:\/\//.test(raw) ? raw : `https://${raw}`))
    .filter((url) => !seenUrls.has(url))
    .map((url, i) => {
      const host = new URL(url).hostname.replace(/^www\./, '')
      const label = host.split('.')[0]
      return { profileId: profile.id, url, label: label.charAt(0).toUpperCase() + label.slice(1), order: nextOrder(profile.links) + i }
    })

  const entries = (prefix: string) =>
    Array.from({ length: Number(fd.get(`${prefix}_count`) ?? 0) }, (_, i) => `${prefix}_${i}`)
      .filter((p) => fd.get(`${p}_include`) === 'on' && text(fd, `${p}_title`))
      .map((p) => ({
        title: text(fd, `${p}_title`)!,
        subtitle: text(fd, `${p}_subtitle`),
        startDate: fromMonth(text(fd, `${p}_start`)),
        endDate: fd.get(`${p}_current`) === 'on' ? null : fromMonth(text(fd, `${p}_end`)),
        isCurrent: fd.get(`${p}_current`) === 'on',
        description: text(fd, `${p}_description`),
        bullets: lines(fd, `${p}_bullets`),
      }))

  const experiences = entries('exp').map((e, i) => ({
    profileId: profile.id,
    position: e.title,
    company: e.subtitle,
    startDate: e.startDate,
    endDate: e.endDate,
    isCurrent: e.isCurrent,
    description: experienceMarkdown({ description: e.description, missions: e.bullets }),
    order: nextOrder(profile.experiences) + i,
  }))

  const educations = entries('edu').map((e, i) => ({
    profileId: profile.id,
    title: e.title,
    institution: e.subtitle,
    startDate: e.startDate,
    endDate: e.endDate,
    description: [e.description, ...e.bullets].filter(Boolean).join('\n') || null,
    order: nextOrder(profile.educations) + i,
  }))

  const makeReference = fd.get('makeReference') === 'on'

  await prisma.$transaction([
    prisma.cvProfile.update({ where: { id: profile.id }, data: profileData }),
    prisma.cvSkill.createMany({ data: [...skills, ...tools] }),
    prisma.cvLanguage.createMany({ data: languages }),
    prisma.cvCertification.createMany({ data: certifications }),
    prisma.cvLink.createMany({ data: links }),
    prisma.cvExperience.createMany({ data: experiences }),
    prisma.cvEducation.createMany({ data: educations }),
    ...(makeReference
      ? [
          prisma.cvDocument.updateMany({
            where: { profileId: profile.id, documentType: 'REFERENCE', id: { not: doc.id } },
            data: { documentType: 'ARCHIVED' },
          }),
        ]
      : []),
    prisma.cvDocument.update({
      where: { id: doc.id },
      data: { appliedAt: new Date(), ...(makeReference && { documentType: 'REFERENCE' as const }) },
    }),
  ])

  done()
  redirect('/cv/parcours?imported=1')
}

export async function markVersionExported(id: string) {
  await requireUser()
  await prisma.cvVersion.updateMany({ where: { id, status: { in: ['DRAFT', 'IN_PROGRESS', 'VALIDATED'] } }, data: { status: 'EXPORTED' } })
  done()
}
