import '@umstack/core/css/navbar'
import { cls } from './cls.js'
import type { NavbarMaxWidth } from '@umstack/core'
import { type ReactNode, type Ref } from 'react'
import { useI18n } from './i18n.js'

export interface NavbarProps {
  maxWidth?: NavbarMaxWidth
  bordered?: boolean
  blurred?: boolean
  position?: 'static' | 'sticky'
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

export function Navbar({
  maxWidth,
  bordered,
  blurred,
  position,
  className,
  children,
  ref,
}: NavbarProps) {
  return (
    <header
      ref={ref}
      className={cls('navbar', className)}
      data-position={position}
      data-max-width={maxWidth}
      {...(bordered ? { 'data-bordered': '' } : {})}
      {...(blurred ? { 'data-blurred': '' } : {})}
    >
      <div className="navbar-container">
        {children}
      </div>
    </header>
  )
}

export interface NavbarBrandProps {
  className?: string
  children?: ReactNode
}

export function NavbarBrand({ className, children }: NavbarBrandProps) {
  return (
    <div className={cls('navbar-brand', className)}>
      {children}
    </div>
  )
}

export interface NavbarContentProps {
  justify?: 'start' | 'center' | 'end'
  className?: string
  children?: ReactNode
}

export function NavbarContent({ justify, className, children }: NavbarContentProps) {
  return (
    <div className={cls('navbar-content', className)} data-justify={justify}>
      {children}
    </div>
  )
}

export interface NavbarItemProps {
  active?: boolean
  className?: string
  children?: ReactNode
}

export function NavbarItem({ active, className, children }: NavbarItemProps) {
  return (
    <div
      className={cls('navbar-item', className)}
      data-active={active ? 'true' : undefined}
    >
      {children}
    </div>
  )
}

export interface NavbarMenuToggleProps {
  'aria-label'?: string
  isOpen?: boolean
  onChange?: (isOpen: boolean) => void
  className?: string
  children?: ReactNode
}

export function NavbarMenuToggle({
  'aria-label': ariaLabel,
  isOpen,
  onChange,
  className,
  children,
}: NavbarMenuToggleProps) {
  const i18n = useI18n()
  const handleClick = () => {
    onChange?.(!isOpen)
  }

  return (
    <button
      type="button"
      className={cls('navbar-toggle', className)}
      aria-label={ariaLabel ?? i18n.t('navbar.toggleNavigation', 'Toggle navigation')}
      aria-expanded={Boolean(isOpen)}
      onClick={handleClick}
    >
      {children ?? <span className="navbar-toggle-icon" aria-hidden="true">{'\u2630'}</span>}
    </button>
  )
}

export interface NavbarMenuProps {
  isOpen?: boolean
  className?: string
  children?: ReactNode
}

export function NavbarMenu({ isOpen, className, children }: NavbarMenuProps) {
  return (
    <div
      className={cls('navbar-menu', className)}
      role="menu"
      hidden={!isOpen}
      data-open={isOpen ? 'true' : undefined}
    >
      {children}
    </div>
  )
}
