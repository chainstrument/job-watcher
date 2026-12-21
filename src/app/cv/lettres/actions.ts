'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { getProfile } from '@/lib/cv/profile'
import { parseDateInput } from '@/lib/application'
import { todayUtc } from '@/lib/cv/letter'

export type LetterFormState = { ok: boolean; error?: string; at?: number } | null

const text = (fd: FormData, name: string) => {
  const v = fd.get(name)
  return typeof v === 'string' && v.trim() ? v.trim() : null
}

async function requireUser() {
  const session = await auth()
  if (!session?.user) throw new Error('Non autorisé')
}

function done() {
  revalidatePath('/cv/lettres', 'layout')
  revalidatePath('/applications')
}

export async function createLetter(fd: FormData) {
  await requireUser()
  const profile = await getProfile()
  const isTemplate = fd.get('isTemplate') === 'on'

  const [source, application, job] = await Promise.all([
    text(fd, 'fromId') ? prisma.coverLetter.findUnique({ where: { id: text(fd, 'fromId')! } }) : null,
    text(fd, 'applicationId') ? prisma.application.findUnique({ where: { id: text(fd, 'applicationId')! } }) : null,
    text(fd, 'jobId') ? prisma.job.findUnique({ where: { id: text(fd, 'jobId')! } }) : null,
  ])

  const company = application?.company ?? job?.company ?? (source?.isTemplate ? null : source?.company) ?? null
  const position = application?.position ?? job?.title ?? (source?.isTemplate ? null : source?.position) ?? null
  const title =
    text(fd, 'title') ?? (company && position ? `${company} — ${position}` : isTemplate ? 'Nouveau modèle' : 'Nouvelle lettre')

  const letter = await prisma.coverLetter.create({
    data: {
      profileId: profile.id,
      title,
      isTemplate,
      company: isTemplate ? null : company,
      position: isTemplate ? null : position,
      subject: source?.subject ?? (isTemplate ? 'Candidature au poste de {poste}' : position ? `Candidature au poste de ${position}` : null),
      body: source?.body ?? '',
      place: source?.place ?? profile.location,
      letterDate: isTemplate ? null : todayUtc(),
      applicationId: application?.id ?? (source?.isTemplate ? null : source?.applicationId) ?? null,
      jobId: job?.id ?? (source?.isTemplate ? null : source?.jobId) ?? null,
      cvVersionId: source?.isTemplate ? null : (source?.cvVersionId ?? null),
    },
  })
  done()
  redirect(`/cv/lettres/${letter.id}?mode=edit`)
}

export async function saveLetter(id: string, _: LetterFormState, fd: FormData): Promise<LetterFormState> {
  await requireUser()
  const title = text(fd, 'title')
  if (!title) return { ok: false, error: 'Le titre est obligatoire.' }

  await prisma.coverLetter.update({
    where: { id },
    data: {
      title,
      isTemplate: fd.get('isTemplate') === 'on',
      company: text(fd, 'company'),
      position: text(fd, 'position'),
      recipientName: text(fd, 'recipientName'),
      recipientAddress: text(fd, 'recipientAddress'),
      subject: text(fd, 'subject'),
      body: text(fd, 'body') ?? '',
      place: text(fd, 'place'),
      letterDate: parseDateInput(text(fd, 'letterDate')),
      jobId: text(fd, 'jobId'),
      applicationId: text(fd, 'applicationId'),
      cvVersionId: text(fd, 'cvVersionId'),
    },
  })
  done()
  return { ok: true, at: Date.now() }
}

export async function duplicateLetter(id: string) {
  await requireUser()
  const source = await prisma.coverLetter.findUniqueOrThrow({ where: { id } })
  const copy = await prisma.coverLetter.create({
    data: {
      profileId: source.profileId,
      title: `${source.title} (copie)`,
      isTemplate: source.isTemplate,
      company: source.company,
      position: source.position,
      recipientName: source.recipientName,
      recipientAddress: source.recipientAddress,
      subject: source.subject,
      body: source.body,
      place: source.place,
      letterDate: source.letterDate,
      jobId: source.jobId,
      applicationId: source.applicationId,
      cvVersionId: source.cvVersionId,
    },
  })
  done()
  redirect(`/cv/lettres/${copy.id}?mode=edit`)
}

export async function deleteLetter(id: string) {
  await requireUser()
  await prisma.coverLetter.delete({ where: { id } })
  done()
  redirect('/cv/lettres')
}
