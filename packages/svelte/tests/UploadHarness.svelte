<script lang="ts">
  import { untrack, type ComponentProps } from 'svelte'
  import Upload from '../src/Upload.svelte'

  type UploadProps = ComponentProps<typeof Upload>
  let { initial }: { initial: UploadProps } = $props()
  let options = $state(untrack(() => ({ ...initial })))

  export function update(next: Partial<UploadProps>) {
    options = { ...options, ...next }
  }
</script>

<form>
  <Upload {...options} />
</form>
