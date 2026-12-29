import type { Request } from 'express'
import type { CargoClassMetadata } from '../metadata'

/** Raw request containers the binder reads field values from. */
export type BindSources = {
    req: Request
    body: any
    query: any
    params: any
    header: any
    session: any
    file: any
    /** Nested classes bound so far, by the parent's source object they also read. Set only when unknown fields are rejected. */
    nestedReaders: Map<object, Set<CargoClassMetadata>> | undefined
}
