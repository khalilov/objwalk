import { type ObjwalkSettings } from './types'

declare global {
  var objwalk: ObjwalkSettings | undefined
}

export const settings: ObjwalkSettings = (globalThis.objwalk ??= { paths: { cache: 1024 } })
