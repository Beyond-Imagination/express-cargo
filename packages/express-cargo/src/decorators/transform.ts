import type { Request } from 'express'
import { CargoClassMetadata } from '../metadata'
import { TypedPropertyDecorator } from '../types'

/**
 * Transforms the property value using a custom function.
 * @param transformer - A function that receives the value cast to the field's type and returns the transformed value.
 * A primitive or date field given several values, such as a repeated query key, receives them as an array instead,
 * and the result is then cast to the field's type. An error thrown by the function is reported as the field's error.
 * @example
 * ```ts
 *  @Transform((val: string) => val.trim())
 *  name: string;
 * ```
 */
export function Transform<T>(transformer: (value: T) => T): TypedPropertyDecorator<T> {
    return (target: Object, propertyKey: string | symbol): void => {
        const classMeta = new CargoClassMetadata(target)
        const fieldMeta = classMeta.getFieldMetadata(propertyKey)
        fieldMeta.setTransformer(transformer)
        fieldMeta.pushAppliedDecorator({ name: Transform.name, category: 'transform', args: [transformer] })
        classMeta.setFieldMetadata(propertyKey, fieldMeta)
    }
}

/**
 * Injects a value from the Express Request object directly into the property.
 * @param transformer - A function that receives the Express Request and returns the desired value.
 * @example
 * ```ts
 *  @Request((req) => req?.headers['x-custom-header'] as string)
 *  clientIp: string;
 * ```
 */
export function Request<T>(transformer: (req: Request) => T): TypedPropertyDecorator<T> {
    return (target: Object, propertyKey: string | symbol): void => {
        const classMeta = new CargoClassMetadata(target)
        const fieldMeta = classMeta.getFieldMetadata(propertyKey)

        fieldMeta.setRequestTransformer(transformer)
        fieldMeta.pushAppliedDecorator({ name: Request.name, category: 'request', args: [transformer] })
        classMeta.setFieldMetadata(propertyKey, fieldMeta)
        classMeta.setRequestFieldList(propertyKey)
    }
}

/**
 * Defines a virtual property that is calculated based on other properties of the instance.
 * @remarks
 * Every source field is bound before any virtual field runs, so a virtual property may read them regardless of declaration order.
 * Virtual fields are computed in declaration order, however, so one that reads **another virtual field** must be declared after it.
 * @param transformer - A function that receives the current object instance.
 * @example
 * ```ts
 *  @Virtual((obj) => `${obj.firstName} ${obj.lastName}`)
 *  fullName: string;
 * ```
 */
export function Virtual<T>(transformer: (obj: any) => T): TypedPropertyDecorator<T> {
    return (target: Object, propertyKey: string | symbol): void => {
        const classMeta = new CargoClassMetadata(target)
        const fieldMeta = classMeta.getFieldMetadata(propertyKey)

        fieldMeta.setVirtualTransformer(transformer)
        fieldMeta.pushAppliedDecorator({ name: Virtual.name, category: 'virtual', args: [transformer] })
        classMeta.setFieldMetadata(propertyKey, fieldMeta)
        classMeta.setVirtualFieldList(propertyKey)
    }
}
