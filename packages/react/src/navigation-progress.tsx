import '@umstack/core/css/navigation-progress'
import {
  cls,
  NavigationProgressController,
  type NavigationApiLike,
  type NavigationProgressOptions,
  type NavigationProgressPosition,
  type NavigationProgressSnapshot,
} from '@umstack/core'
import { useEffect, useRef, useState, type HTMLAttributes, type Ref } from 'react'

export type {
  NavigationApiLike,
  NavigationProgressOptions,
  NavigationProgressPosition,
  NavigationProgressSnapshot,
}

export interface NavigationProgressProps
  extends NavigationProgressOptions,
    Omit<HTMLAttributes<HTMLDivElement>, 'color' | 'children'> {
  ref?: Ref<HTMLDivElement>
}

export function NavigationProgress(props: NavigationProgressProps) {
  const {
    active,
    value,
    useNavigationApi = true,
    delay = 120,
    position = 'fixed',
    color = 'primary',
    label = 'Page loading',
    navigation,
    onProgressChange,
    className,
    ref,
    'aria-label': ariaLabel,
    ...rest
  } = props

  const optionsRef = useRef<NavigationProgressOptions>({
    active, value, useNavigationApi, delay, position, color, label, navigation, onProgressChange,
  })
  optionsRef.current = {
    active, value, useNavigationApi, delay, position, color, label, navigation, onProgressChange,
  }
  const barRef = useRef<HTMLDivElement | null>(null)
  const controllerRef = useRef<NavigationProgressController | null>(null)
  const [snapshot, setSnapshot] = useState<NavigationProgressSnapshot>(() => {
    const initial = new NavigationProgressController(optionsRef.current, () => {})
    return initial.snapshot
  })

  useEffect(() => {
    const controller = new NavigationProgressController(optionsRef.current, setSnapshot)
    controllerRef.current = controller
    controller.connect()
    setSnapshot(controller.snapshot)
    return () => {
      controller.disconnect()
      controllerRef.current = null
    }
  }, [])

  useEffect(() => {
    controllerRef.current?.update({
      active, value, useNavigationApi, delay, position, color, label, navigation, onProgressChange,
    })
  }, [active, value, useNavigationApi, delay, position, color, label, navigation, onProgressChange])

  useEffect(() => {
    barRef.current?.style.setProperty('--navigation-progress-scale', String(snapshot.value / 100))
  }, [snapshot.value])

  return (
    <div
      {...rest}
      ref={ref}
      role="progressbar"
      className={cls('navigation-progress', className)}
      aria-label={ariaLabel ?? label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={snapshot.value}
      aria-hidden={!snapshot.visible}
      data-position={position}
      data-color={color}
      data-visible={snapshot.visible ? 'true' : undefined}
    >
      <div ref={barRef} className="navigation-progress-bar" />
    </div>
  )
}
