import { Toast, ToastRegion } from '@umstack/react'
import { colors, each, type Scene } from '../scene'

const variants = ['solid', 'bordered', 'faded'] as const

export default {
  viewport: { width: 480, height: 860 },
  react: () => (
    <ToastRegion placement="top-right">
      {colors.map(color => <Toast key={color} title={color} color={color} duration={0} closeable>Course saved.</Toast>)}
      {variants.map(variant => <Toast key={variant} title={variant} variant={variant} color="primary" duration={0} />)}
    </ToastRegion>
  ),
  web: `
    <um-toast-region placement="top-right">
      ${each(colors, color => `<um-toast title="${color}" color="${color}" duration="0" closeable description="Course saved."></um-toast>`)}
      ${each(variants, variant => `<um-toast title="${variant}" variant="${variant}" color="primary" duration="0"></um-toast>`)}
    </um-toast-region>`,
} satisfies Scene
