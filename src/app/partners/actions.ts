'use server'

import { revalidatePath } from 'next/cache'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { isPartnerCategory, normalizePartnerName } from '@/lib/partner'

export type PartnerFormState = { error?: string; ok?: boolean } | null

const text = (fd: FormData, name: string) => {
  const v = fd.get(name)
  return typeof v === 'string' && v.trim() ? v.trim() : null
}

export async function savePartner(_: PartnerFormState, fd: FormData): Promise<PartnerFormState> {
  const session = await auth()
  if (!session?.user) return { error: 'Non autorisé' }

  const id = text(fd, 'id')
  const name = text(fd, 'name')
  if (!name) return { error: 'Le nom est obligatoire.' }
  const normalizedName = normalizePartnerName(name) || name.toLowerCase()

  const existing = await prisma.partner.findUnique({ where: { normalizedName } })
  if (existing && existing.id !== id) return { error: `« ${existing.name} » est déjà dans la liste.` }

  const category = text(fd, 'category') ?? 'OTHER'
  const website = text(fd, 'website')
  const data = {
    name,
    normalizedName,
    website: website && !/^https?:\/\//.test(website) ? `https://${website}` : website,
    category: isPartnerCategory(category) ? category : 'OTHER',
    lbaSource: fd.get('lbaSource') === 'on',
    lbaRepublisher: fd.get('lbaRepublisher') === 'on',
    note: text(fd, 'note'),
  }

  if (id) await prisma.partner.update({ where: { id }, data })
  else await prisma.partner.create({ data })
  revalidatePath('/partners')
  return { ok: true }
}

export async function deletePartner(id: string) {
  const session = await auth()
  if (!session?.user) throw new Error('Non autorisé')
  await prisma.partner.delete({ where: { id } })
  revalidatePath('/partners')
}
