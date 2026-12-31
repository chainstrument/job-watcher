'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { parseDateInput } from '@/lib/application'
import { normalizeCompanyName } from '@/lib/company'
import { isTargetPriority, parseTags } from '@/lib/target'

export type TargetFormState = { error?: string; ok?: boolean } | null

const text = (fd: FormData, name: string) => {
  const v = fd.get(name)
  return typeof v === 'string' && v.trim() ? v.trim() : null
}

const url = (fd: FormData, name: string) => {
  const v = text(fd, name)
  return v && !/^https?:\/\//.test(v) ? `https://${v}` : v
}

export async function saveTarget(_: TargetFormState, fd: FormData): Promise<TargetFormState> {
  const session = await auth()
  if (!session?.user) return { error: 'Non autorisé' }

  const name = text(fd, 'name')
  if (!name) return { error: "Le nom de l'entreprise est obligatoire." }
  const normalizedName = normalizeCompanyName(name) || name.toLowerCase()

  const id = text(fd, 'id')
  const existing = await prisma.companyTarget.findUnique({ where: { normalizedName } })
  if (existing && existing.id !== id) {
    return { error: `« ${existing.name} » est déjà dans ta liste${existing.applicationId ? ', dans la vue « Postulées »' : ''}.` }
  }

  const priority = text(fd, 'priority') ?? 'MEDIUM'
  const data = {
    name,
    normalizedName,
    website: url(fd, 'website'),
    location: text(fd, 'location'),
    position: text(fd, 'position'),
    contact: text(fd, 'contact'),
    offerUrl: url(fd, 'offerUrl'),
    note: text(fd, 'note'),
    tags: parseTags(text(fd, 'tags') ?? ''),
    priority: isTargetPriority(priority) ? priority : 'MEDIUM',
    targetDate: parseDateInput(text(fd, 'targetDate')),
  }

  if (id) await prisma.companyTarget.update({ where: { id }, data })
  else await prisma.companyTarget.create({ data })
  revalidatePath('/targets')
  if (fd.has('fromPrefill')) redirect('/targets')
  return { ok: true }
}

export async function reopenTarget(id: string) {
  const session = await auth()
  if (!session?.user) throw new Error('Non autorisé')
  await prisma.companyTarget.update({ where: { id }, data: { applicationId: null } })
  revalidatePath('/targets')
}

export async function deleteTarget(id: string) {
  const session = await auth()
  if (!session?.user) throw new Error('Non autorisé')
  await prisma.companyTarget.delete({ where: { id } })
  revalidatePath('/targets')
}
