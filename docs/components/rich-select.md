# RichSelect

A form field that opens a list of options with pictures, second lines, and groups. It takes one choice or several and can have a search field. Every adapter has it in the main export and the `/rich-select` subpath (`UmRichSelect` in Angular, `um-rich-select` in Web Components). See the [generated guide](rich-select/AGENTS.md) for one example per framework.

## Which select to use

| Need | Component |
| --- | --- |
| A short plain list | Select. It opens the system list, which is best on a phone. |
| Pictures, second lines, groups, or several choices | RichSelect |
| A long list where people type what they look for | Autocomplete or MultiAutocomplete |
| Options with levels | TreeSelect |
| Countries, languages, time zones, currencies | Their own pickers |

## Options

Each option has a unique `value` and a `label`. `description` is the second line, `image` the address of a small picture, `badge` an emoji or initials in its place, `trailing` a short text at the end, `group` the name of its group, and `keywords` other words for search. Options of one group stand together in the order of its first option; options without a group come first.

The picture is decoration with an empty `alt`. Say everything that matters in the label or the second line. All texts are shown as text, never as HTML, and there is no slot for custom content.

## Value

The value is a list of option values: `selectedKeys` (controlled), `defaultSelectedKeys` (uncontrolled), and `onSelectionChange(keys)`. Vue also has `v-model:selected-keys`. Web Components have no controlled mode: read or assign `.selectedKeys`, and listen for `um-selection-change`. A single choice is a list with one value.

A chosen value that `options` does not have stays, is shown as it is, and is submitted. Its option may still be loading, and the list must not delete data of the application.

## Form

A single choice submits one entry, which is empty without a choice. Several choices submit one entry per value (`formData.getAll(name)`) and none without a choice. Reset returns to `defaultSelectedKeys`. A read-only field does not open and is submitted; a disabled one is not.

`required` and `errorMessage` stop the form with the message of the browser. With `validationBehavior="aria"`, or in a form with `novalidate`, they only show the message.

## Keyboard

| Where | Key | Result |
| --- | --- | --- |
| Field | Enter, Space, Up, Down | Open. Focus moves to the search field or to the list |
| List | Up, Down, Page Up, Page Down, Home, End | Move over the options that can be chosen |
| List | A letter | Go to the next name that starts with it |
| List | Enter, Space | Choose. A single choice also closes the list |
| Search | Up, Down, Page Up, Page Down, Enter | The same; Space, Home, and End belong to the text |
| Both | Escape | Close and return to the field |
| Both | Tab | Close and go on from the field |
