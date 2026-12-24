<script lang="ts">
  import { useToast } from '../src/toast.js'

  const toast = useToast()
</script>

<button
  type="button"
  class="launch"
  onclick={() => {
    toast.add({ title: 'First', duration: 0 })
    toast.add({ title: 'Second', duration: 0 })
  }}
>
  Notify
</button>
