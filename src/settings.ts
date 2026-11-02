export type ObjwalkConfig = {
  paths: {
    cache: number | null
  }
}

declare global {
  var objwalk: ObjwalkConfig | undefined
}

export const settings = globalThis.objwalk ??= { paths: { cache: 1024 } }
