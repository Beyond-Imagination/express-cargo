import { CargoFieldError } from '../errors'
import { CargoFieldMetadata } from '../metadata'
import { castDateDefault } from '../dateLike'
import { ValidatorRule } from '../validatorRule'

// Marks errors raised because a value could not be cast to the field's type. The property is a non-enumerable
// symbol, so the error stays a plain CargoFieldError for users; a WeakSet lookup measured slower on this path.
const CAST_ERROR = Symbol('cargo:castError')

function isCastError(error: CargoFieldError): boolean {
    return (error as any)[CAST_ERROR] === true
}

/** Marks an error as failing the field's value like a type-cast error, so its validators do not run on it. */
export function markCastError<T extends CargoFieldError>(error: T): T {
    Object.defineProperty(error, CAST_ERROR, { value: true })
    return error
}

/** Creates a type-cast error; {@link validateCastField} keeps validators from repeating it. */
export function castError(errorKey: string, message: string): CargoFieldError {
    return markCastError(new CargoFieldError(errorKey, message))
}

/** True when an error added from `start` onwards is a type-cast error. */
export function hasCastError(errors: CargoFieldError[], start: number): boolean {
    for (let i = start; i < errors.length; i++) {
        if (isCastError(errors[i])) return true
    }
    return false
}

/**
 * Prefixes the errors added from `start` onwards with a nested value's path.
 * Nested objects bind with paths relative to themselves, so a valid request never builds a path string.
 */
export function prefixErrors(errors: CargoFieldError[], start: number, path: string): void {
    for (let i = start; i < errors.length; i++) {
        errors[i].field = `${path}.${String(errors[i].field)}`
    }
}

export function getFieldKey(meta: CargoFieldMetadata, errors: CargoFieldError[]): string | undefined {
    const metaKey = meta.getKey()
    const key = typeof metaKey === 'string' ? metaKey : metaKey.description

    if (!key) {
        errors.push(new CargoFieldError(String(metaKey), 'empty string or symbol is not allowed'))
        return undefined
    }

    return key
}

/** Turns an error thrown while binding a field into that field's error. */
type FieldErrorFactory = (key: string, error: unknown) => CargoFieldError

/** A cross-field validator left until every field of its object is bound. */
export interface PendingCrossField {
    rule: ValidatorRule
    property: string | symbol
    key: string
    onError?: FieldErrorFactory
}

// Matched by type rather than class, so rules from another copy of express-cargo are deferred too.
function isCrossField(rule: ValidatorRule): boolean {
    return rule.type === 'with' || rule.type === 'without'
}

/**
 * Runs the field's validators. Failures are reported under the source key,
 * the same path missing-value and type-cast errors use.
 * Cross-field validators go to `crossFields`: the field they read may not be bound yet. `onError` is kept with
 * them for fields whose binding turns a thrown error into a field error.
 */
export function validateField(
    meta: CargoFieldMetadata,
    property: string | symbol,
    key: string,
    targetObject: any,
    errors: CargoFieldError[],
    crossFields: PendingCrossField[],
    onError?: FieldErrorFactory,
): void {
    for (const rule of meta.getValidators()) {
        if (isCrossField(rule)) {
            crossFields.push({ rule, property, key, onError })
            continue
        }
        const error = rule.validate(targetObject[property], targetObject, key)
        if (error) errors.push(error)
    }
}

export function validateCrossFields(crossFields: PendingCrossField[], targetObject: any, errors: CargoFieldError[]): void {
    for (const { rule, property, key, onError } of crossFields) {
        try {
            const error = rule.validate(targetObject[property], targetObject, key)
            if (error) errors.push(error)
        } catch (error) {
            if (!onError) throw error
            errors.push(onError(key, error))
        }
    }
}

/**
 * Runs the field's validators once casting has added errors (from `castStart` on), unless casting already
 * reported the field's own path: validator errors on a value that failed to cast only repeat the cast error.
 */
export function validateCastField(
    meta: CargoFieldMetadata,
    property: string | symbol,
    key: string,
    targetObject: any,
    errors: CargoFieldError[],
    castStart: number,
    crossFields: PendingCrossField[],
): void {
    let castPaths: (string | symbol)[] | undefined
    for (let i = castStart; i < errors.length; i++) {
        if (isCastError(errors[i])) (castPaths ??= []).push(errors[i].field)
    }
    if (!castPaths) return validateField(meta, property, key, targetObject, errors, crossFields)
    if (castPaths.includes(key)) return

    // The field's own value cast; drop validator errors (e.g. from @Each) on elements that failed to cast.
    const validatorStart = errors.length
    validateField(meta, property, key, targetObject, errors, crossFields)
    let kept = validatorStart
    for (let i = validatorStart; i < errors.length; i++) {
        if (!castPaths.includes(errors[i].field)) errors[kept++] = errors[i]
    }
    errors.length = kept
}

/** The field's default, cast like a request value when the field is date-like (see castDateDefault). */
function defaultValue(meta: CargoFieldMetadata): unknown {
    const result = castDateDefault(meta.getBoundType(), meta.getArrayElementType(), meta.getDefault())
    if ('error' in result) throw new Error(result.error)
    return copyDefault(result.value)
}

// Arrays, plain objects and dates are copied so a handler that mutates the bound default cannot change the next request's.
// Other objects (class instances, maps, sets) are kept as they are. `seen` keeps circular references circular in the copy.
function copyDefault(value: unknown, seen?: WeakMap<object, unknown>): unknown {
    if (value === null || typeof value !== 'object') return value
    seen ??= new WeakMap()
    const copied = seen.get(value)
    if (copied) return copied
    if (Array.isArray(value)) {
        const copy: unknown[] = []
        seen.set(value, copy)
        for (const item of value) copy.push(copyDefault(item, seen))
        return copy
    }
    if (value instanceof Date) return new Date(value)
    const proto = Object.getPrototypeOf(value)
    if (proto !== Object.prototype && proto !== null) return value
    const copy: Record<string | symbol, unknown> = Object.assign(Object.create(proto), value)
    seen.set(value, copy)
    for (const key of Reflect.ownKeys(copy)) copy[key] = copyDefault(copy[key], seen)
    return copy
}

export function handleMissing(
    meta: CargoFieldMetadata,
    property: string | symbol,
    key: string,
    value: any,
    targetObject: any,
    errors: CargoFieldError[],
): boolean {
    if (value !== undefined && value !== null) {
        return false
    }

    if (meta.getDefault() !== undefined) {
        targetObject[property] = defaultValue(meta)
        return true
    }

    if (meta.getOptional()) {
        targetObject[property] = null
        return true
    }

    errors.push(new CargoFieldError(key, `${key} is required`))
    return true
}
