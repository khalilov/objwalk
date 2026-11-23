import { settings } from '../settings'
import { type ObjwalkTraceEntry } from '../types'

declare const performance: { now(): number }

let reporting = false

const now = () => (typeof performance === 'undefined' ? Date.now() : performance.now())

export const trace = <Method extends (...args: never[]) => unknown>(
  method: ObjwalkTraceEntry['method'],
  operation: Method
): Method => {
  const traced = (...args: Parameters<Method>) => {
    const { trace } = settings

    if (trace && reporting === false) {
      const startedAt = now()

      try {
        return operation(...args)
      } finally {
        const duration = now() - startedAt

        reporting = true
        try {
          trace({ method, duration })
        } catch {
          // Tracing must preserve the operation's result or error.
        } finally {
          reporting = false
        }
      }
    }

    return operation(...args)
  }

  return traced as Method
}
