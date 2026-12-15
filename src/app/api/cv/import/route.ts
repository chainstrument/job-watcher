import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getProfile } from '@/lib/cv/profile'
import { ACCEPTED_TYPES, MAX_UPLOAD_BYTES, extractText } from '@/lib/cv/extract'

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null)
  const file = form?.get('file')
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: 'Aucun fichier reçu.' }, { status: 400 })
  }
  if (!(file.type in ACCEPTED_TYPES)) {
    return NextResponse.json({ error: 'Format non supporté : seuls les fichiers PDF et DOCX sont acceptés.' }, { status: 415 })
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: 'Fichier trop volumineux (4 Mo maximum).' }, { status: 413 })
  }

  const data = new Uint8Array(await file.arrayBuffer())

  let extractedText: string
  try {
    extractedText = (await extractText(data, file.type)).trim()
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    return NextResponse.json({ error: `Impossible de lire le document (${reason}). Le fichier est peut-être corrompu ou protégé.` }, { status: 422 })
  }
  if (!extractedText) {
    return NextResponse.json(
      { error: "Aucun texte n'a pu être extrait. Le PDF est probablement une image scannée : utilise un PDF texte ou un DOCX." },
      { status: 422 },
    )
  }

  const profile = await getProfile()
  const doc = await prisma.cvDocument.create({
    data: { profileId: profile.id, fileName: file.name, mimeType: file.type, size: file.size, data, extractedText },
    select: { id: true },
  })

  return NextResponse.json({ id: doc.id }, { status: 201 })
}
