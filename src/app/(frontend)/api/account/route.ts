import { getPayload } from 'payload'
import config from '@payload-config'
import { appAuth } from '@/lib/app-auth'

export async function GET() {
  const user = await appAuth.currentUser()
  return Response.json({ user: user ? { name: user.name, role: user.role } : null })
}
export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site')
    return Response.json({ error: 'Request not allowed.' }, { status: 403 })
  try {
    const data = await request.json()
    if (data.mode === 'logout') {
      await appAuth.logout()
      return Response.json({ success: true })
    }
    if (
      typeof data.email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) ||
      typeof data.password !== 'string' ||
      data.password.length < 8
    ) {
      return Response.json(
        { error: 'Enter a valid email and a password of at least 8 characters.' },
        { status: 400 },
      )
    }
    if (data.mode === 'signup') {
      if (
        typeof data.name !== 'string' ||
        !data.name.trim() ||
        data.name.length > 100 ||
        !['donor', 'ngo', 'volunteer'].includes(data.role)
      )
        return Response.json(
          { error: 'Please enter your name and choose a role.' },
          { status: 400 },
        )
      const payload = await getPayload({ config })
      await payload.create({
        collection: 'users',
        overrideAccess: false,
        data: {
          email: data.email.trim().toLowerCase(),
          password: data.password,
          name: data.name.trim(),
          role: data.role,
        },
      })
    }
    const user = await appAuth.login(data.email.trim().toLowerCase(), data.password)
    return Response.json({ user: { name: user.name, role: user.role } })
  } catch {
    return Response.json(
      {
        error:
          'Unable to sign in or create this account. Check your credentials, or try another email.',
      },
      { status: 400 },
    )
  }
}
