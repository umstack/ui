'use client'

/* Profile page. Keep this comment. */
import * as React from 'react'
import {
  // Actions
  Button as Action,
  Card, // surface
  /* rows */ Table,
  TableHeader,
  Link,
  type ButtonProps,
  Input,
} from '@nextui-org/react' // design system
import { Divider } from "@heroui/divider";
import { Divider as Line } from '@umstack/react'
import { TextField } from '@mui/material'

const defaults = { isRequired: true }

export function Profile({ tone, onSave }: { tone: ButtonProps['color']; onSave: () => void }) {
  return (
    <section>
      {/* The first action */}
      <Action isDisabled /* until loaded */ color="primary" // main
        onPress={() => onSave()}>Save</Action>
      <Card isPressable onPress={() => onSave()}>Open</Card>
      <Input {...defaults} label="Name" isDisabled />
      <Input label="City" isDisabled />
      <Table aria-label="People"><TableHeader>{[]}</TableHeader></Table>
      <Link isExternal href="/a">A</Link>
      <Divider />
      <Line />
      <TextField label="Other library" disabled />
      <p title="isDisabled">{'<Button isDisabled>'} {String(tone)}</p>
    </section>
  )
}
