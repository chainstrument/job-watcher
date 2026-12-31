'use server'

import { revalidatePath } from 'next/cache'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { isApplicationStatus, parseDateInput } from '@/lib/application'

export type ApplicationFormState = { error?: string; ok?: boolean } | null

const text = (fd: FormData, name: string) => {
  const v = fd.get(name)
  return typeof v === 'string' && v.trim() ? v.trim() : null
}

export async function saveApplication(_: ApplicationFormState, fd: FormData): Promise<ApplicationFormState> {
  const session = await auth()
  if (!session?.user) return { error: 'Non autorisé' }

  const company = text(fd, 'company')
  const position = text(fd, 'position')
  const appliedAt = parseDateInput(text(fd, 'appliedAt'))
  if (!company || !position || !appliedAt) return { error: "L'entreprise, le poste et la date sont obligatoires." }

  const status = text(fd, 'status') ?? 'APPLIED'
  const offerUrl = text(fd, 'offerUrl')
  const data = {
    company,
    position,
    appliedAt,
    status: isApplicationStatus(status) ? status : 'APPLIED',
    offerUrl: offerUrl && !/^https?:\/\//.test(offerUrl) ? `https://${offerUrl}` : offerUrl,
    location: text(fd, 'location'),
    contact: text(fd, 'contact'),
    followUpAt: parseDateInput(text(fd, 'followUpAt')),
    note: text(fd, 'note'),
  }

  const id = text(fd, 'id')
  if (id) await prisma.application.update({ where: { id }, data })
  else {
    const targetId = text(fd, 'targetId')
    await prisma.application.create({ data: { ...data, ...(targetId && { target: { connect: { id: targetId } } }) } })
  }
  revalidatePath('/applications')
  revalidatePath('/targets')
  return { ok: true }
}

export async function deleteApplication(id: string) {
  const session = await auth()
  if (!session?.user) throw new Error('Non autorisé')
  await prisma.application.delete({ where: { id } })
  revalidatePath('/applications')
  revalidatePath('/targets')
}
