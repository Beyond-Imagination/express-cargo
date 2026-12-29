import { Source } from '../types'
import { CargoFieldError } from '../errors'
import { BindSources } from './types'
import { CargoClassMetadata } from '../metadata'
import { analyzeCargoSchema, nestedClassesOf } from '../analysis'

// Params, headers and session are not checked: they hold keys the caller did not choose, such as `host`.
const CHECKED_SOURCES = ['body', 'query', 'file'] as const
type CheckedSource = (typeof CHECKED_SOURCES)[number]

const DECLARED_KEYS_CACHE = new WeakMap<CargoClassMetadata, Partial<Record<CheckedSource, Set<string>>>>()

/** The keys a class reads from the given source object, computed once per class. */
function declaredKeys(metaClass: CargoClassMetadata, source: CheckedSource): Set<string> {
    let cached = DECLARED_KEYS_CACHE.get(metaClass)
    if (!cached) DECLARED_KEYS_CACHE.set(metaClass, (cached = {}))
    return (cached[source] ??= collectKeys(metaClass, source, new Set(), new Set()))
}

function collectKeys(metaClass: CargoClassMetadata, source: CheckedSource, keys: Set<string>, visited: Set<CargoClassMetadata>): Set<string> {
    if (visited.has(metaClass)) return keys
    visited.add(metaClass)

    for (const { meta } of metaClass.getFieldEntries()) {
        const fieldSource = meta.getSource() === 'files' ? 'file' : meta.getSource()
        if (fieldSource === source) {
            const key = meta.getKey()
            keys.add(typeof key === 'string' ? key : String(key.description))
            continue
        }
        // A nested class replaces only its own source, so its fields from other sources read the same object as this class.
        for (const nested of nestedClassesOf(meta)) collectKeys(analyzeCargoSchema(nested).rootMeta, source, keys, visited)
    }
    return keys
}

/**
 * Adds an error for every request key the class does not declare.
 * @param nestedSource - The source a nested object came from; only that source is checked, as the parent checks the rest.
 * @param discriminator - The `@Type` discriminator property, which the nested class need not declare.
 */
export function rejectUnknownFields(
    metaClass: CargoClassMetadata,
    sources: BindSources,
    errors: CargoFieldError[],
    nestedSource?: Source,
    discriminator?: string,
): void {
    for (const source of CHECKED_SOURCES) {
        if (nestedSource !== undefined && nestedSource !== source) continue

        const data = sources[source]
        // Raw, text and array bodies have no named fields.
        if (typeof data !== 'object' || data === null || Array.isArray(data) || ArrayBuffer.isView(data)) continue

        const declared = declaredKeys(metaClass, source)
        for (const key of Object.keys(data)) {
            if (!declared.has(key) && key !== discriminator) errors.push(new CargoFieldError(key, `${key} is not allowed`))
        }
    }
}
