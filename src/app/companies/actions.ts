'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { companyHref, normalizeCompanyName } from '@/lib/company'

export type AddCompanyState = { error?: string } | null

const text = (fd: FormData, name: string) => {
  const v = fd.get(name)
  return typeof v === 'string' && v.trim() ? v.trim() : null
}

export async function addManualCompany(_: AddCompanyState, fd: FormData): Promise<AddCompanyState> {
  const session = await auth()
  if (!session?.user) return { error: 'Non autorisé' }

  const name = text(fd, 'name')
  if (!name) return { error: "Le nom de l'entreprise est obligatoire." }
  const normalizedName = normalizeCompanyName(name) || name.toLowerCase()

  const website = text(fd, 'website')
  const existing = await prisma.manualCompany.findUnique({ where: { normalizedName } })
  if (existing) return { error: `« ${existing.name} » a déjà été ajoutée.` }

  await prisma.manualCompany.create({
    data: {
      name,
      normalizedName,
      website: website && !/^https?:\/\//.test(website) ? `https://${website}` : website,
      location: text(fd, 'location'),
      note: text(fd, 'note'),
    },
  })
  revalidatePath('/companies', 'layout')
  redirect(companyHref(name))
}

export async function deleteManualCompany(id: string) {
  const session = await auth()
  if (!session?.user) throw new Error('Non autorisé')
  await prisma.manualCompany.delete({ where: { id } })
  revalidatePath('/companies', 'layout')
  redirect('/companies')
}
