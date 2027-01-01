import { flush, onSettled } from 'solid-js'

/**
 * Connects a core controller to the mounted element. Solid forbids flush() inside onSettled, and a controller may change
 * its state while it connects (for a `novalidate` form, for example): Solid renders those changes by itself.
 */
export function onConnected(connect: (flushChanges: () => void) => () => void) {
  onSettled(() => {
    let connected = false
    const disconnect = connect(() => { if (connected) flush() })
    connected = true
    return disconnect
  })
}
