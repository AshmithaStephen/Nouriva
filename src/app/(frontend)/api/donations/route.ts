import { getPayload } from 'payload'
import config from '@payload-config'
import { appAuth } from '@/lib/app-auth'

export async function GET() {
  const user = await appAuth.currentUser()
  if (!user) return Response.json({ docs: [] })
  const payload = await getPayload({ config })
  const result = await payload.find({
    collection: 'donations',
    overrideAccess: false,
    user,
    sort: '-createdAt',
    limit: 100,
    depth: 1,
  })
  return Response.json({ docs: result.docs })
}
export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site')
    return Response.json({ error: 'Request not allowed.' }, { status: 403 })
  const user = await appAuth.currentUser()
  if (!user || user.role !== 'donor')
    return Response.json(
      { error: 'Sign in with a donor account to save your donation.' },
      { status: 401 },
    )
  try {
    const form = await request.formData()
    const text = (key: string) => String(form.get(key) ?? '').trim()
    const foodName = text('foodName'),
      category = text('category'),
      quantity = Number(text('quantity'))
    const preparedAt = text('preparedAt'),
      pickupDeadline = text('pickupDeadline'),
      storage = text('storage'),
      location = text('location')
    if (
      !foodName ||
      foodName.length > 150 ||
      !location ||
      location.length > 300 ||
      !['Produce', 'Prepared meals', 'Bakery', 'Pantry', 'Dairy'].includes(category) ||
      !['Ambient', 'Refrigerated', 'Frozen', 'Hot-held'].includes(storage) ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 10000 ||
      !Number.isFinite(Date.parse(preparedAt)) ||
      Date.parse(preparedAt) > Date.now() ||
      !Number.isFinite(Date.parse(pickupDeadline)) ||
      Date.parse(pickupDeadline) <= Date.now() ||
      Date.parse(pickupDeadline) <= Date.parse(preparedAt)
    )
      return Response.json(
        {
          error:
            'Check all fields. Preparation must be in the past and pickup must be in the future.',
        },
        { status: 400 },
      )
    const payload = await getPayload({ config })
    const file = form.get('photo')
    let photo
    if (file instanceof File && file.size) {
      if (
        file.size > 5 * 1024 * 1024 ||
        !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
      )
        return Response.json(
          { error: 'Upload a JPG, PNG or WebP image under 5 MB.' },
          { status: 400 },
        )
      const media = await payload.create({
        collection: 'media',
        overrideAccess: false,
        user,
        data: { alt: foodName },
        file: {
          data: Buffer.from(await file.arrayBuffer()),
          mimetype: file.type,
          name: file.name,
          size: file.size,
        },
      })
      photo = media.id
    }
    const doc = await payload.create({
      collection: 'donations',
      overrideAccess: false,
      user,
      data: {
        foodName,
        category: category as 'Produce',
        quantity,
        preparedAt: new Date(preparedAt).toISOString(),
        pickupDeadline: new Date(pickupDeadline).toISOString(),
        storage: storage as 'Ambient',
        location,
        photo,
        donor: user.id,
      },
    })
    return Response.json({ success: true, id: doc.id })
  } catch {
    return Response.json(
      { error: 'We could not save your donation. Please check the fields and try again.' },
      { status: 400 },
    )
  }
}
