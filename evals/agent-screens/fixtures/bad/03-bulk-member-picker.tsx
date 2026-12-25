import { Button } from '@umstack/react/button'
import { Checkbox, CheckboxGroup } from '@umstack/react/checkbox'

export function BulkMemberPicker() {
  return (
    <form onSubmit={(e) => e.preventDefault()}>
      <CheckboxGroup>
        <Checkbox value="u-1">Member 1</Checkbox>
      </CheckboxGroup>
      <Button isLoading>Assign</Button>
    </form>
  )
}
