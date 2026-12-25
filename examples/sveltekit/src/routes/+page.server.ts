import { fail } from '@sveltejs/kit'
import { tracks } from '#lib/tracks.ts'
import type { Actions } from './$types'

export const actions: Actions = {
  default: async ({ request }) => {
    const data = await request.formData()
    const values = {
      fullName: String(data.get('fullName') ?? '').trim(),
      track: String(data.get('track') ?? ''),
      accepted: data.has('accepted'),
    }
    const track = tracks.find(option => option.value === values.track)
    const errors = {
      fullName: values.fullName ? undefined : 'Enter your name.',
      track: track ? undefined : 'Choose a track from the list.',
      accepted: values.accepted ? undefined : 'Confirm that you will attend.',
    }

    if (!track || errors.fullName || errors.accepted) return fail(400, { values, errors })
    return { registered: `Registered ${values.fullName} for ${track.label}.` }
  },
}
