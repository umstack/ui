/** A promise that the test settles itself. `settle` lets everything that waits for it run. */
export function deferred<T = void>() {
  let resolve!: (value: T) => void
  let reject!: (reason: Error) => void
  const promise = new Promise<T>((onResolve, onReject) => { resolve = onResolve; reject = onReject })
  const settle = async () => { for (let turn = 0; turn < 5; turn++) await Promise.resolve() }
  return {
    promise,
    resolve: async (value: T) => { resolve(value); await settle() },
    reject: async () => { reject(new Error('failed')); await settle() },
  }
}
