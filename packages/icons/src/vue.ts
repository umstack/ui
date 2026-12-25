import { defineComponent, h, type PropType } from 'vue'
import { iconSvgAttributes } from './render.js'
import type { IconDefinition } from './types.js'

export const UmIcon = defineComponent({
  name: 'UmIcon',
  props: {
    icon: { type: Object as PropType<IconDefinition>, required: true },
    size: { type: [Number, String] as PropType<number | string>, default: undefined },
    strokeWidth: { type: Number, default: undefined },
    label: { type: String, default: undefined },
    className: { type: String, default: undefined },
    mirrorRtl: { type: Boolean, default: true },
  },
  setup(props) {
    return () => h(
      'svg',
      iconSvgAttributes(props.icon, {
        size: props.size,
        strokeWidth: props.strokeWidth,
        label: props.label,
        className: props.className,
        mirrorRtl: props.mirrorRtl,
      }),
      props.icon.nodes.map((node, index) => h(node.tag, { key: index, ...node.attrs })),
    )
  },
})
