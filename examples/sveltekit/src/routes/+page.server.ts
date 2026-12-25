import { fail } from '@sveltejs/kit'

export const actions = {
  default: async ({ request }: { request: Request }) => {
    const data = await request.formData()
    const fullName = String(data.get('fullName') ?? '').trim()
    const track = String(data.get('track') ?? '')
    const accepted = data.get('accepted') !== null

    if (!fullName) {
      return fail(400, { fullName, track, error: 'Enter your name before submitting.' })
    }
    if (!accepted) {
      return fail(400, { fullName, track, error: 'Accept the workshop terms to register.' })
    }
    return { registered: true, fullName, track }
  },
}
