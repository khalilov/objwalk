# objwalk specification

This document describes the public API in the current source tree, including changes
not yet released. [README.md](README.md) provides examples; [tests](tests/) exercise
the contracts.

## Public API and shared types

All functions and types below are named exports from `objwalk`.

```ts
type ObjwalkObject = Record<string, any>
type WalkKey = string | number
type ExtractMapping = Record<string, string | string[]>

type PickOptions = {
  inherited?: boolean
  ignore?: readonly string[]
}

type DiffOperation = { type: 'set'; path: string[]; value: unknown } | { type: 'delete'; path: string[] }
```

| Function                           | Return value                                               | Mutation and identity                                                                     |
| ---------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `pick(data, path?, options?)`      | Selected value, selection object, key list, or `undefined` | Selected values retain their references                                                   |
| `is(data, path, type, options?)`   | Boolean                                                    | Reads the path; can report mismatch metadata                                              |
| `set(data, path, value, options?)` | Input object                                               | Mutates the input; assigned values are not cloned                                         |
| `flush(data, path)`                | Input object                                               | Mutates the input                                                                         |
| `extract(source, mapping)`         | New result object                                          | Selected values are not cloned                                                            |
| `each(data, callback, options?)`   | `undefined`                                                | Passes original values to callbacks                                                       |
| `map(data, callback, options?)`    | New array or dictionary                                    | Callback returns each replacement value; pruned and returned values can retain references |
| `merge(target, ...sources)`        | Target object                                              | Mutates the target; replacement values are not cloned                                     |
| `clone(value)`                     | Value of the same declared generic type                    | Recursively copies supported objects and arrays                                           |
| `equally(a, b, paths?)`            | `boolean`                                                  | Does not assign to the inputs                                                             |
| `diff(first, last)`                | `DiffOperation[]`                                          | Does not assign to inputs; operation values retain references                             |
| `parse(raw, options?)`             | `unknown`                                                  | Ready objects and arrays retain their references                                          |
| `stringify(value, options?)`       | `string \| undefined`                                      | Uses native JSON serialization                                                            |
| `config(options)`                  | `undefined`                                                | Updates shared settings; does not clear caches                                            |

`pick`, `set`, and `flush` use `{}` when their `data` argument is `undefined`.
`set` and `flush` still require the path argument. `pick` defaults its path to `''`.
Their declared data contract is `ObjwalkObject`; this is not a guarantee that all
functions accept every possible JavaScript value. `each` accepts `any`; `map`
accepts dictionaries and readonly arrays; `clone` is generic; `equally`, `diff`, `parse`, and `stringify` accept `unknown` inputs.
`extract` requires an object and a mapping; `merge` requires an object target.

Except for the documented JSON error handling, exceptions from callbacks, getters,
setters, proxies, or native property operations propagate. Mutations already made
before an exception are not rolled back. Functions are synchronous and do not await
callback results. User callbacks and property accessors can have their own side effects.

## Paths

Paths are strings, not arrays of literal segments. A dot separates object properties.
An explicit array segment has the form `items[0]`; its parser matches
`^(\w+)\[(\d+)\]$`. Use canonical non-negative decimal indexes and a word-character
property name for this syntax. A bracket segment resolves only when its named value
is an array. Ordinary segments use property lookup.

Supported examples are `user.name`, `items[0].title`, and
`groups[0].items[1].id`. Quoted brackets, escaping dots, negative indexes, and nested
brackets such as `matrix[0][1]` are not supported path operators. Unsupported syntax
is not automatically rejected: a segment can instead be treated as a literal key.
There is no general path validator.

| Syntax              | Interpretation                                           |
| ------------------- | -------------------------------------------------------- |
| `user.name`         | Property traversal                                       |
| `items[0].title`    | Explicit array index followed by property traversal      |
| `user.{name,email}` | Terminal key selection in `pick`                         |
| `user.{*}`          | Terminal key listing in `pick`                           |
| `items[n].title`    | Array mapping in `extract`, paired with a source mapping |

Key selection is interpreted by `pick`, including source paths passed through
`pick` by `extract`. The other path operations treat selection segments as literal keys.
`[n]` is not a wildcard for the other functions.

Empty paths have operation-specific meanings:

- `pick(data, '')` returns the root value.
- `is(data, '', type)` tests the root value.
- `equally(a, b, [''])` compares the whole input values.
- `flush(data, '')` does nothing.
- `set(data, '', value)` assigns the property whose key is the empty string.

Traversal paths from `each` and `map` are descriptive strings, not a lossless encoding
of arbitrary keys. Literal dots, brackets, and empty keys can make them ambiguous.
A root array produces paths such as `[0]`, which do not have the named-array-segment
form above. Use `each`'s literal `segments` or `diff`'s operation paths when exact keys matter.

## pick

`pick(data, path?, options?)` reads a path without creating intermediate containers.
Missing or nullish intermediate values produce `undefined`. Valid falsy values are
preserved. An explicit array index outside the array resolves to `undefined`, unless
a value is available through the configured property lookup.

`PickOptions` defaults to `{ inherited: true, ignore: [] }`. `inherited: false`
restricts every property and array-index lookup to own properties. `ignore` matches
exact string keys, including array indexes represented as strings, at every lookup.

Terminal selection trims whitespace around comma-separated keys and removes empty
entries. One selected key returns its value. Multiple selected keys return a new
object containing every selected key, including keys whose values are `undefined`.
Selection requires an object value; an unresolved or primitive selection base returns
`undefined`. The selection operation does not clone selected values.

`{*}` returns own enumerable string keys, filtered by `ignore`, in `Object.keys`
order. It returns `[]` for arrays, primitives, nullish values, or unresolved paths;
it does not list inherited keys even when inherited lookup is enabled.

## is

`is(data, path, type, options?)` returns whether a value exists at the path and
matches `type`. Use the eight JavaScript `typeof` names plus `array` and `null`.
Arrays and null match their own types. Other non-null objects match `object`.
Inherited properties are visible, and bracket indexes use their original string
spelling. An absent path, including an array hole with no inherited value,
returns false even for the expected type `undefined`.

On failure, `options.onMismatch` receives `{ path, expected, actual, reason }`.
The reason is `missing` for an unresolved path, `undefined` for a present
undefined value, or `type-mismatch` for other incompatible types. The
`actual` field is a type name or `missing`. The callback receives no value.
Without a callback the check is silent. Lookup and callback errors propagate.

## set

`set(data, path, value)` mutates and returns the same input object. It uses direct
property lookup and assignment, without `PickOptions` or the key filter from `merge`.

For an ordinary intermediate segment, missing, nullish, and primitive values are
replaced with `{}`. Existing object values, including arrays, are reused.
For an array segment, a non-array named value is replaced with `[]`. A later index
extends the array, leaving holes before that index. An intermediate indexed value
is initialized to `{}` only when it is `undefined`; existing null or primitive
indexed values are not normalized into objects for further traversal.

The final property or array slot is assigned even when `value` is `undefined`.
Assignment is distinct from deletion.

`set(data, path, value, { strict: true })` creates missing intermediate objects
and arrays. It throws `TypeError` for incompatible intermediate values (including
an own `undefined`), inherited properties, accessors, read-only destinations,
and unsafe keys (`__proto__`, `constructor`, `prototype`, or an array's
`length`). A bracket index outside the native array-index range throws
`RangeError`. Ordinary intermediate segments can traverse objects and arrays.
Bracket segments require an array and use a numeric index, as in default mode.

Strict writes preserve existing references and attach a missing branch only after
the full path has been checked. Ordinary objects and arrays remain unchanged on
failure. Side effects performed by user-defined Proxy traps are outside this
guarantee.

## flush

`flush(data, path)` accepts `path: string | string[]`. Each path deletes an own
property using native `delete`, and the function returns the same input object.

- Path arrays are processed in order and are not modified. Holes are skipped.
- Empty lists, empty paths, missing paths, and nullish or primitive parents are no-ops.
- Traversal and deletion use only own properties, including explicit array indexes.
- Missing containers are not created; empty parents are not removed.
- Overlapping and repeated paths are processed against the state left by earlier paths.
- Deleting an array slot leaves a hole; length and later indexes are unchanged.
- An exception stops processing immediately. Earlier deletions remain applied and
  later paths are not processed.

## extract

`extract(source, mapping)` creates a result root. Mapping keys are destination paths;
values are source paths or ordered arrays of fallback source paths.

Mappings are processed in `Object.entries(mapping)` order. A direct source path is
read with `pick` and written with `set`, even when its value is `undefined`.
A fallback array selects the first value that is not `undefined`; `null`, `false`,
`0`, and `''` all count as resolved. Holes are skipped and later paths are not read
after a match. If none resolve, that mapping performs no assignment.

For array mapping, use one `[n].` marker in both the destination path and its string
source path, for example `'items[n].title': 'products[n].name'`. The source prefix
must resolve to an array. Each present source item is read using the source suffix
and assigned at the corresponding destination index. A non-array source produces
no assignments. Multiple mapping markers and fallback arrays of array mappings
are outside this mapping contract.

The result root is new, but selected objects are assigned by reference. Overlapping
destination writes can therefore modify objects shared with the source. `extract`
does not provide an independent deep snapshot.

## each

```ts
type EachCallback<TKey extends WalkKey | undefined = WalkKey, TValue = any, TMetadata extends boolean = true> = (
  key: TKey,
  value: TValue,
  ...metadata: TMetadata extends true ? [path: string, segments: WalkKey[]] : []
) => unknown

type EachEntry<TMetadata extends boolean = true> = {
  key: WalkKey | undefined
  value: any
} & (TMetadata extends true ? { path: string; segments: WalkKey[] } : {})

type EachOptions<TMetadata extends boolean = true> = {
  metadata?: TMetadata
  root?: boolean
  shallow?: boolean
  descend?: (entry: EachEntry<TMetadata>) => boolean
} & (TMetadata extends true ? { metadata?: true } : { metadata: false })
```

`each(data, callback, options?)` walks objects and arrays depth first, visiting a
value before its children. Objects enumerate own enumerable string keys in
`Object.keys` order; symbols and non-enumerable properties are not enumerated.
Arrays visit numeric indexes in ascending order, using native `every` iteration:
absent slots are skipped, inherited indexed values can be visited, and non-index
properties are not traversed. Any non-null object can be a container; functions
are leaves, and built-in collection internals are not traversed.

`root` defaults to `false`. When enabled, the root is visited first with key
`undefined`, path `''`, and segments `[]`, even for primitive, nullish, or empty
inputs. Otherwise a primitive or nullish root has no visits. Object keys are
strings and array indexes are numbers. In the default deep mode, callback keys
are typed as `WalkKey` without root visits; enabled or dynamic root options use
`WalkKey | undefined`. Shallow key and value types are described below.

Returning exactly `false` from the callback stops the entire traversal, including
siblings and remaining ancestor branches. Other return values, including other
falsy values, are ignored. A stopped container does not invoke `descend` or visit
children; subsequent values are not read. The function returns `undefined` after
both completion and early stopping.

`descend` is evaluated only for containers, after their callback. It also runs for
an excluded root container. Returning `false` skips that container's children and
continues with siblings. It does not stop the entire traversal.

`shallow` defaults to `false`. With `shallow: true`, only immediate root children
are visited, plus the root when requested. Child values are passed by reference;
their contents are not read. `descend` is evaluated only for the root because
child containers are already at the shallow limit. Root pruning and stopping via
callback `false` keep their existing meanings. Cyclic child values are safe when
the shallow limit prevents following them.

With literal `shallow: true` and root visits disabled, dictionary keys are typed
as `string` and values as the dictionary's value type; readonly array keys are
`number` and values are the element type. Heterogeneous inputs produce the union
of their immediate value types. With root visits enabled or a dynamic root flag,
the key type additionally includes `undefined`, and the value type additionally
includes the root container's type. These key/value unions are not correlated
for control-flow narrowing; narrow a union value before accessing its fields.

Deep traversal, dynamic shallow flags, and unknown or mixed array/dictionary inputs retain the
general key and value types. An arbitrary `descend` predicate does not narrow
them. `EachCallback<TKey, TValue>` supports explicitly typed callbacks; `TValue`
defaults to `any` to preserve existing callback type declarations.
`EachEntry.value` in `descend` remains general because the predicate can see
different container levels, including the root.

`metadata` defaults to `true`. With literal `metadata: false`, callbacks receive
exactly two arguments, `(key, value)`, and `descend` receives only `{ key, value }`.
Neither paths nor segment arrays are constructed. Callback stopping, root visits,
shallow limits, enumeration and pruning remain unchanged. A root key is still
`undefined`. Path-based pruning requires metadata to remain enabled.

`EachCallback<TKey, TValue, TMetadata>`, `EachEntry<TMetadata>` and
`EachOptions<TMetadata>` default `TMetadata` to `true` for existing declarations.
Use `false` for explicitly typed metadata-free calls and `boolean` for a dynamic
flag. Dynamic callbacks must handle either no metadata arguments or the complete
`[path, segments]` tuple; predicates must narrow the entry before reading metadata.
The existing shallow key/value inference also applies without metadata.

Object keys are collected when entering a container; values are read as visited.
For arrays, native iteration captures the starting length: appended slots beyond
that length are not visited. Callback and `descend` receive separate copies of
`segments`; modifying those copies does not change traversal paths. `value` remains
the original value. Cycles are not detected. Separate and nested invocations do
not share stop state.

### Walking without metadata

Disable metadata when filtering and processing depend only on keys or values:

```ts
import { each, type EachOptions, type WalkKey } from 'objwalk'

const skipped = { secret: 'hidden' }
const data = { keep: { count: 2 }, skip: skipped }
const visited: Array<WalkKey | undefined> = []
const options: EachOptions<false> = {
  metadata: false,
  root: true,
  descend: ({ value }) => value !== skipped,
}

each(
  data,
  (key) => {
    visited.push(key)
  },
  options
)
// visited: [undefined, 'keep', 'count', 'skip']
```

The root callback runs first. The skipped container itself is visited, but its
`secret` property is not read. Returning `false` from a callback would instead
stop all remaining visits before evaluating that container's `descend`.
Adding `shallow: true` limits visits to the root and its immediate entries, with
`descend` evaluated only for the root. A primitive root is visited only with
`root: true`, still using exactly `(undefined, value)`.

Neither callback nor predicate receives placeholder metadata fields: there are
exactly two callback arguments and no `path`/`segments` properties on the entry.
TypeScript rejects callbacks requiring a path and access to missing entry fields.
For a dynamic metadata flag, use `EachOptions<boolean>` and handle the optional
metadata tuple or narrow the predicate entry with `'path' in entry`.
Filters that distinguish the same key at different locations require metadata.
Disabling it does not disable pruning, add cycle detection, or affect `map`.

## map

```ts
type MapCallback<TResult = unknown, TKey extends WalkKey = WalkKey, TValue = any> = (
  key: TKey,
  value: TValue,
  path: string
) => TResult

type MapOptions = {
  descend?: EachOptions['descend']
  shallow?: boolean
}
```

`map(data, callback, options?)` transforms a dictionary or array without assigning
into the input. An array root produces a new array; a dictionary root produces a
new ordinary object. The root is excluded from callback visits. Every visited
property or array index retains its literal key; its value becomes the callback's
return value. `false`, `null`, and `undefined` are stored as ordinary results;
there is no callback return value for stopping, filtering, or deleting entries.
Callback replacements are not traversed again, including returned objects and arrays.

The callback receives `(key, value, path)`. Object keys are strings, array indexes
are numbers, and paths follow `each`'s descriptive string format. No accumulator or
store argument exists. `MapCallback`'s first generic argument is the return value
rather than the former store type; the optional second argument is the key type,
and the optional third argument is the input value type (default `any`).
Array results are typed as `TResult[]`; dictionary results as
`Record<string, TResult>`. A dictionary-or-array union input produces the matching
union result type. Readonly input arrays are accepted and produce mutable new arrays.
Deep callback values are typed as `any`, since earlier child transformations can
change their contents.

Deep traversal is the default. Plain objects and arrays are recursively mapped
before their containing value is passed to the callback. Thus callbacks run in
postorder: children first, then their parent, with the root still excluded.
A container callback receives a newly built container containing its already
mapped children. A pruned container callback instead receives the original value
by reference. `Date`, `RegExp`, other non-plain objects, and functions are leaves:
they are passed directly to the callback without rebuilding their internal state.
The root dictionary's own entries are enumerated regardless of its prototype;
the plain-object restriction applies to nested traversal.

Objects enumerate own enumerable string keys; inherited, symbol, and non-enumerable
properties are excluded. Literal dots, brackets, empty keys, and `__proto__` are
preserved as own data properties rather than parsed as paths. Result objects use
`Object.prototype`; source prototypes and descriptors are not copied. Array indexes
follow `each` iteration, preserving length and absent slots. An explicitly returned
`undefined` is an own slot, whereas an unvisited hole remains absent. Inherited
indexed values can be visited; extra array properties are excluded.

`descend` runs on each original traversable container before visiting children,
including the excluded root. It receives `EachEntry` with literal `segments`;
modifying these segments does not alter traversal paths. Returning `false` prunes
children, then the container's callback processes the original value as a whole.
Pruning the root produces an empty container of the same kind, with no callback
visits. This timing differs from `each`, which calls its callback before `descend`.

`shallow` defaults to `false`. With literal `shallow: true`, only immediate root
children are mapped: dictionary callback keys are typed as `string`, and statically
known array keys as `number`. The input value type is inferred from the dictionary
values or array elements, including readonly and heterogeneous inputs. A shallow
`Record<string, T>` or readonly `T[]` passes `T` to its callback. Deep calls, dynamic
shallow flags, and union inputs keep `WalkKey` and general callback values. An
arbitrary `descend` predicate does not narrow these types. The shallow overloads
use `<TResult, TValue = any>`: calls that explicitly provide only `TResult` retain
the default `any` value type for compatibility. Omit explicit type arguments for
full inference, or provide both result and value types. When both
options are present, `descend` is evaluated only for the root, because child
containers are already at the shallow limit.

Traversed containers are new. Pruned containers, special objects, and values
returned by the callback may share references with the input. Each occurrence of
a shared traversable container is mapped separately. Cycles are not detected;
pruning can prevent descent into a cyclic branch. Exceptions from callbacks,
getters, and `descend` propagate. The function does not roll back callback side
effects or await promises returned by callbacks.

This replaces the published accumulator-based contract. Migrate
`map(data, (key, value, store, path) => { store[key] = transform(value) }, store)`
to `map(data, (key, value, path) => transform(value), options)` when the result
retains input keys. Callers that build a different structure should use `each`
and manage their accumulator explicitly. Old stores are not accepted as options,
and there is no compatibility overload or `undefined` placeholder.

## merge

`merge<T extends ObjwalkObject>(target: T, ...sources: unknown[]): T` mutates and
returns the target. Sources are applied left to right. A source is processed only
when its prototype is `Object.prototype` or `null`; other root sources are ignored.

Each source uses its own enumerable string entries. Entry values are read by
`Object.entries` before that source's assignments begin. Keys `__proto__`,
`constructor`, and `prototype` are skipped at every recursive merge level.
Symbols and non-enumerable source keys are not merged.

When the current target value and source value are both plain objects, they are
merged recursively. Otherwise the source value replaces the target value by
reference, including arrays, `Date`, `null`, and `undefined`. Replacement objects
are not traversed just because they have been assigned. The operation does not
guarantee cycle handling or preserve a snapshot of source values beyond each
source's entry collection.

## clone

`clone<T>(value: T, options?: { enumerable?: boolean }): T` returns primitive values and functions unchanged. Arrays
and ordinary object properties are recursively copied with a reference store,
preserving their shared references and circular links within the copied graph.

- Arrays copy indexed values up to their length into a new array. Holes become
  explicit `undefined` entries; extra properties and symbol keys are not copied.
- Other objects use `Reflect.ownKeys`, including symbols and non-enumerable keys,
  to read values and assign them to a new ordinary object. Custom prototypes and
  property descriptors are not preserved; accessors are evaluated rather than copied.
- `Date` uses a new instance with the same timestamp; `RegExp` uses its source and
  flags. Their custom properties are not copied, `lastIndex` is not retained, and
  repeated references to these special values are not deduplicated by the store.
- There is no specialized copying of `Map`, `Set`, typed-array internal state, or
  class invariants. The generic return type does not guarantee preservation of
  those runtime capabilities.

With `{ enumerable: true }`, arrays and other objects recurse through own
enumerable string keys only. Arrays retain their length and holes. The rules
for `Date` and `RegExp` are unchanged. Omitting the option or passing
`{ enumerable: false }` uses the default behavior.

Property access errors propagate. The implementation does not assign to the source.

## equally

`equally(a: unknown, b: unknown, pathsOrOptions?: string[] | { enumerable?: boolean }): boolean`
performs deep comparison.
Omitting `paths`, or passing `undefined`, compares the whole values. Providing a
path list compares only the selected values; all must match. An empty list returns
`true`, holes are skipped, and comparison stops at the first mismatch. Unselected
properties and later paths are not read.

Path reads use ordinary dot and explicit array-index lookup with inherited
properties enabled. Missing paths resolve to `undefined`, so a missing value and
an explicit `undefined` value compare equally. `''` selects the root. Selection
syntax and `[n]` mappings are not interpreted.

For whole values or each selected value:

- Strictly identical values compare equal, including `0` and `-0`.
- `NaN` compares equal to `NaN`. Other primitive values use strict equality.
- Two `Date` instances compare timestamps; two `RegExp` instances compare source
  and flags. Distinct invalid dates have unequal timestamps under strict equality.
  A `Date` or `RegExp` cannot equal a value of the other type or an ordinary object.
- An array and a non-array compare unequal. Arrays compare lengths and indexed
  values in both dense and sparse arrays. A hole reads as `undefined`, including
  when compared against an explicit `undefined` slot. Inherited indexed values
  follow ordinary property lookup. Comparison is independent of argument order
  for inputs without access side effects. Values are read once per compared index,
  and reading stops at the first mismatch. Extra string and symbol properties
  are not compared.
- Other objects compare all own string and symbol keys, including non-enumerable
  keys, then recursively compare values. Key order, prototypes, and descriptors
  are not compared. Accessors are evaluated.
- Previously visited object pairs allow circular graphs to terminate; alias
  identity across otherwise equal object graphs is not required.

Pass `{ enumerable: true }` to compare the whole values using only own
enumerable string keys at every level. Array lengths still count, and a hole
and an enumerable index containing `undefined` are distinct. The rules for
`Date` and `RegExp` are unchanged. Omitting the option or passing
`{ enumerable: false }` uses the default behavior.

There is no specialized comparison of collection internal state such as `Map`
or `Set` entries. The same rules apply to whole-value and selected-path comparisons.

## diff

`diff(first: unknown, last: unknown): DiffOperation[]` describes changes from the
first value to the last. Equal inputs produce `[]`.

When both values at a location are plain objects, comparison recurses through own
enumerable string keys. Inherited, symbol, and non-enumerable properties are not
part of that recursion. Other values, including arrays, use `equally` and are
replaced as a whole when unequal. Newly added values are also set as a whole.

Paths are arrays of literal string keys. `[]` identifies a root replacement.
They are not string-path arguments for `pick`, `set`, or `flush`, and must not be
joined with dots when keys can contain path punctuation.

Changed and added values are visited in the last object's key order. Removals
are emitted when leaving their containing branch, in the first object's key
order, before moving to the next branch. An own `undefined` value is distinct
from deletion. Empty parents remain; prototype and descriptor changes are not
reported during plain-object recursion.

Operations contain original references from `last`, without cloning. No patch
applier, options argument, or cycle detection is provided. Acyclic shared references
are supported. JSON serialization can drop an `undefined` operation value, so the
operation list is not a lossless JSON transport for every JavaScript value.

## parse and stringify

```ts
type ParseOptions = {
  fallback?: unknown
  onError?: (error: unknown) => void
  reviver?: Parameters<typeof JSON.parse>[1]
}

type StringifyOptions = {
  fallback?: string
  onError?: (error: unknown) => void
  replacer?: ParseOptions['reviver'] | Parameters<typeof JSON.stringify>[1]
  space?: string | number
}
```

`parse(raw: unknown, options?): unknown` returns ready arrays and plain objects
by reference without walking them or calling `reviver`. Plain objects include
null-prototype objects. Other values use
`JSON.parse(typeof raw === 'string' ? raw : String(raw), reviver)`.
`ArrayBuffer` and array-buffer views always use the text path; there is no binary
decoder. The result can be any JSON root type, or the arbitrary result of a
reviver. There is no generic `parse<T>()` or object-only mode.

`stringify(value: unknown, options?): string | undefined` always calls native
`JSON.stringify` with `replacer` and `space`. Strings are serialized as strings,
not treated as already serialized JSON. Native omission, array-null replacement,
formatting, `toJSON`, and callback `this` binding are preserved.

Both functions catch exceptions from their normal operation, including recognition,
conversion, getters, proxies, and JSON callbacks. On an exception, `onError`, when
provided, receives the original thrown value once, then the function returns
`fallback`, which defaults to `undefined`. A throwing `onError` propagates its
exception without being called again. Its return value is ignored.

Fallback applies only to exceptions. Valid `null`, `false`, `0`, and `''` are
preserved. A root reviver result of `undefined`, or native `stringify(undefined)`,
does not invoke error handling or use the fallback. A string fallback or throwing
handler does not narrow stringify's public `string | undefined` return type.
Callback side effects are not rolled back. There is no logging, JSON repair, or
domain-shape validation.

## Verification

`npm test` type-checks source and tests through `tsconfig.test.json`, then runs
Vitest. This includes compile-time `expectTypeOf` assertions. `npm run build` generates ESM,
CommonJS, and declarations; `npm run pack:check` inspects the npm package contents.

## config

```ts
type ObjwalkConfig = {
  paths?: {
    cache: number | null
  }
  trace?: ((entry: ObjwalkTraceEntry) => void) | null
}

config(options: ObjwalkConfig): void
```

`config({ paths: { cache } })` sets the maximum entry count of each of the two
private FIFO caches: `pick` selections, keyed by the original path, and prepared
path segments, keyed by the string passed to the shared parser. Both default to
1024 entries. A cache hit does not refresh insertion order. The segment cache
serves `pick`, `is`, parent reads in `flush`, and selected paths in `equally`.
`set` and the final segment of `flush` use the same segment syntax and parse
without inserting entries into the read cache.

When supplied, `paths.cache` must be a positive safe integer or `null`. A positive limit enables caching;
`null` disables cache reads and writes, parsing paths on every call. Zero,
negative or fractional numbers, `NaN`, infinities and other invalid values throw
`RangeError` without changing the setting. There is no unlimited mode.

Changing configuration does not clear either cache. Disabled caches retain their
existing entries, which can be reused when a numeric limit is restored. Reducing
the limit trims each cache before its next insertion; hits alone do not trim it.
Increasing the limit preserves existing entries.

Set `trace` to a callback to receive `{ method, duration }` after each public
operation, including when it throws. Duration is elapsed milliseconds at the
clock’s available precision. It includes work done by the operation and excludes
the callback. Calls made inside the callback and internal operations
are not reported as separate events. A throwing callback leaves the operation's
result or error intact. Use `trace: null` to disable tracing. Omitted settings
retain their previous values.

Settings live in `globalThis.objwalk` (`window.objwalk` in browsers). Package
instances in the same JavaScript realm reuse that object, but maintain separate
private caches. Separate realms, including workers, have separate settings.
Use `config` to update the settings rather than replacing the global object.

Caches store only parsed path descriptions, never sources, returned values or
read options. Source mutations and the current `inherited`/`ignore` options are
observed on every read; getters and proxy errors retain their usual behavior.
An empty read path still returns the source without preparing read segments.

For a bounded set of frequently reused paths, choose a limit large enough to
retain that set. Cycling through more distinct paths than the limit can cause
continuous eviction and cost more than disabled caching. Larger limits retain
more memory; entries vary in size with path length and segment count.

```ts
import { config, pick } from 'objwalk'

const data = { user: { name: 'Ada' } }

config({ paths: { cache: 4096 } })
pick(data, 'user.name') // Prepare and cache the path
pick(data, 'user.name') // Reuse the parsed path, read the current value
config({ paths: { cache: null } })
pick(data, 'user.name') // Parse again; do not read or update the caches
config({ paths: { cache: 4096 } })
pick(data, 'user.name') // Previously cached descriptions can be reused
```
