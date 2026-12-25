import { Checkbox, CheckboxGroup } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

export default {
  own: ['web'],
  react: () => (
    <Pair>
      <CheckboxGroup label="Destinations" description="Choose any" defaultValue={['kyiv']} required>
        <Checkbox value="kyiv">Kyiv</Checkbox>
        <Checkbox value="lviv">Lviv</Checkbox>
      </CheckboxGroup>
      <CheckboxGroup label="Invalid" orientation="horizontal" validationState="invalid" errorMessage="Choose at least one">
        <Checkbox value="kyiv">Kyiv</Checkbox>
        <Checkbox value="lviv">Lviv</Checkbox>
      </CheckboxGroup>
    </Pair>
  ),
  web: pair(
    `<um-checkbox-group label="Destinations" description="Choose any" default-value='["kyiv"]' required>
      <um-checkbox value="kyiv">Kyiv</um-checkbox>
      <um-checkbox value="lviv">Lviv</um-checkbox>
    </um-checkbox-group>`,
    `<um-checkbox-group label="Invalid" orientation="horizontal" validation-state="invalid" error-message="Choose at least one">
      <um-checkbox value="kyiv">Kyiv</um-checkbox>
      <um-checkbox value="lviv">Lviv</um-checkbox>
    </um-checkbox-group>`,
  ),
} satisfies Scene
