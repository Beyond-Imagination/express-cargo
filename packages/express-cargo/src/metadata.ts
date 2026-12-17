import 'reflect-metadata'
import type { Request } from 'express'
import { AppliedDecorator, DecoratorScope, Source, TypeOptions, TypeResolver, TypeThunk, ValidArrayElementType } from './types'
import { ValidatorRule } from './validatorRule'
import { staticTypeTarget } from './utils'

type FieldEntry = { property: string | symbol; meta: CargoFieldMetadata }

/**
 * Merged field lists for a class, precomputed once by {@link CargoClassMetadata.resolve}.
 */
interface ResolvedFieldLists {
    fields: (string | symbol)[]
    requestFields: (string | symbol)[]
    virtualFields: (string | symbol)[]
    allFields: (string | symbol)[]
    fieldMetadata: Map<string | symbol, CargoFieldMetadata>
    fieldEntries: FieldEntry[]
    requestFieldEntries: FieldEntry[]
    virtualFieldEntries: FieldEntry[]
}

/**
 * Manages metadata for a cargo class.
 * Handles field registration and retrieval; call {@link CargoClassMetadata.resolve}
 * to precompute the merged field lists once decoration is complete.
 */
export class CargoClassMetadata {
    private resolved?: ResolvedFieldLists

    constructor(private target: any) {}

    /**
     * Precomputes every merged field list once and stores the result on this instance.
     *
     * Call this after decoration is complete (i.e. during {@link analyzeCargoSchema}); from then on
     * the read accessors return the precomputed lists instead of walking the prototype chain.
     * Because the schema is frozen by analysis time, no cache invalidation is needed.
     */
    resolve(): this {
        const allFields = this.getFieldListByKey(this.getAllFieldsKey())
        const fields = this.getFieldListByKey(this.getFieldKey())
        const requestFields = this.getFieldListByKey(this.getRequestFieldKey())
        const virtualFields = this.getFieldListByKey(this.getVirtualFieldKey())
        const fieldMetadata = new Map(allFields.map(propertyKey => [propertyKey, this.getFieldMetadata(propertyKey)] as const))
        const entries = (properties: (string | symbol)[]): FieldEntry[] =>
            properties.map(property => ({ property, meta: fieldMetadata.get(property) ?? this.getFieldMetadata(property) }))
        this.resolved = {
            fields,
            requestFields,
            virtualFields,
            allFields,
            fieldMetadata,
            fieldEntries: entries(fields),
            requestFieldEntries: entries(requestFields),
            virtualFieldEntries: entries(virtualFields),
        }
        return this
    }

    getMetadataKey(propertyKey: string | symbol): string {
        return `cargo:${String(propertyKey)}`
    }

    getFieldKey(): string {
        return `cargo:fields`
    }

    getRequestFieldKey(): string {
        return 'cargo:requestFields'
    }

    getVirtualFieldKey(): string {
        return 'cargo:virtualFields'
    }

    getAllFieldsKey(): string {
        return 'cargo:allFields'
    }

    getFieldMetadata(propertyKey: string | symbol): CargoFieldMetadata {
        const resolved = this.resolved?.fieldMetadata.get(propertyKey)
        if (resolved) return resolved

        const metadataKey = this.getMetadataKey(propertyKey)
        const own: CargoFieldMetadata | undefined = Reflect.getOwnMetadata(metadataKey, this.target)
        if (own) return own
        // An inherited field is copied so a subclass that redeclares it leaves the parent's metadata untouched.
        const inherited: CargoFieldMetadata | undefined = Reflect.getMetadata(metadataKey, this.target)
        return inherited ? inherited.inheritTo(this.target, propertyKey) : new CargoFieldMetadata(this.target, propertyKey)
    }

    setFieldMetadata(propertyKey: string | symbol, meta: CargoFieldMetadata): void {
        const metaKey = this.getMetadataKey(propertyKey)
        Reflect.defineMetadata(metaKey, meta, this.target)
        this.setFieldListByKey(this.getAllFieldsKey(), propertyKey)
    }

    private getFieldListByKey(metadataKey: string): (string | symbol)[] {
        const fields = new Set<string | symbol>()
        let current = this.target
        while (current && current !== Object.prototype) {
            const currentFields = Reflect.getMetadata(metadataKey, current) || []
            currentFields.forEach((f: string | symbol) => fields.add(f))
            current = Object.getPrototypeOf(current)
        }

        return Array.from(fields)
    }

    private setFieldListByKey(metadataKey: string, propertyKey: string | symbol): void {
        const existing = this.getFieldListByKey(metadataKey)
        if (!existing.includes(propertyKey)) {
            Reflect.defineMetadata(metadataKey, [...existing, propertyKey], this.target)
        }
    }

    getFieldList(): (string | symbol)[] {
        return this.resolved?.fields ?? this.getFieldListByKey(this.getFieldKey())
    }

    getFieldEntries(): FieldEntry[] {
        return this.resolved?.fieldEntries ?? this.getFieldList().map(property => ({ property, meta: this.getFieldMetadata(property) }))
    }

    setFieldList(propertyKey: string | symbol): void {
        this.setFieldListByKey(this.getFieldKey(), propertyKey)
    }

    getRequestFieldList(): (string | symbol)[] {
        return this.resolved?.requestFields ?? this.getFieldListByKey(this.getRequestFieldKey())
    }

    getRequestFieldEntries(): FieldEntry[] {
        return this.resolved?.requestFieldEntries ?? this.getRequestFieldList().map(property => ({ property, meta: this.getFieldMetadata(property) }))
    }

    setRequestFieldList(propertyKey: string | symbol): void {
        this.setFieldListByKey(this.getRequestFieldKey(), propertyKey)
    }

    getVirtualFieldList(): (string | symbol)[] {
        return this.resolved?.virtualFields ?? this.getFieldListByKey(this.getVirtualFieldKey())
    }

    getVirtualFieldEntries(): FieldEntry[] {
        return this.resolved?.virtualFieldEntries ?? this.getVirtualFieldList().map(property => ({ property, meta: this.getFieldMetadata(property) }))
    }

    setVirtualFieldList(propertyKey: string | symbol): void {
        this.setFieldListByKey(this.getVirtualFieldKey(), propertyKey)
    }

    getAllFieldsList(): (string | symbol)[] {
        return this.resolved?.allFields ?? this.getFieldListByKey(this.getAllFieldsKey())
    }
}

/**
 * Stores metadata for a specific field in a cargo class.
 * Contains information about source, validation rules, transformers, and type information.
 */
export class CargoFieldMetadata {
    readonly target: any
    readonly type: any
    private key: string | symbol
    private source: Source
    private optional: boolean
    private defaultValue: any
    private arrayElementType: ValidArrayElementType | undefined
    private validators: ValidatorRule[]
    private transformer: ((value: any) => any) | undefined
    private requestTransformer: ((req: Request) => any) | undefined
    private virtualTransformer: ((obj: object) => any) | undefined
    private enumType: object | undefined
    private typeFn: TypeThunk | TypeResolver | undefined
    private typeOptions: TypeOptions | undefined
    private boundType: unknown
    private readonly decoratorTags: { scope: DecoratorScope; tag: AppliedDecorator }[]

    constructor(target: any, key: string | symbol) {
        this.target = target
        this.type = Reflect.getMetadata('design:type', target, key)
        this.key = key
        this.source = 'body'
        this.validators = []
        this.optional = false
        this.defaultValue = undefined
        this.transformer = undefined
        this.requestTransformer = undefined
        this.virtualTransformer = undefined
        this.enumType = undefined
        this.decoratorTags = []
    }

    /**
     * Copies this metadata onto a subclass. Validators and applied decorators are copied rather than shared,
     * and the subclass's own declared type is used when it has one. `Object` does not count as one: it is what
     * compilers emit for a union such as `number | null`, and using it would drop the parent type's cast.
     */
    inheritTo(target: any, propertyKey: string | symbol): CargoFieldMetadata {
        const copy = new CargoFieldMetadata(target, propertyKey)
        Object.assign(copy, this, {
            target,
            type: copy.type === undefined || copy.type === Object ? this.type : copy.type,
            validators: [...this.validators],
            decoratorTags: [...this.decoratorTags],
        })
        return copy
    }

    getKey(): string | symbol {
        return this.key
    }

    setKey(key: string | symbol) {
        this.key = key
    }

    getSource(): Source {
        return this.source
    }

    setSource(source: Source): void {
        this.source = source
    }

    getValidators(): ValidatorRule[] {
        return this.validators
    }

    addValidator(rule: ValidatorRule): void {
        this.validators.push(rule)
    }

    getOptional(): boolean {
        return this.optional
    }

    setOptional(optional: boolean): void {
        this.optional = optional
    }

    getDefault(): any {
        return this.defaultValue
    }

    setDefault(defaultValue: any): void {
        this.defaultValue = defaultValue
    }

    getArrayElementType(): ValidArrayElementType | undefined {
        return this.arrayElementType
    }

    setArrayElementType(arrayElementType: ValidArrayElementType): void {
        this.arrayElementType = arrayElementType
    }

    getTransformer(): ((value: any) => any) | undefined {
        return this.transformer
    }

    setTransformer(transformer: (value: any) => any): void {
        this.transformer = transformer
    }

    getRequestTransformer(): ((req: Request) => any) | undefined {
        return this.requestTransformer
    }

    setRequestTransformer(transformer: (req: Request) => any): void {
        this.requestTransformer = transformer
    }

    getVirtualTransformer(): ((...value: any[]) => any) | undefined {
        return this.virtualTransformer
    }

    setVirtualTransformer(transformer: (...value: any[]) => any): void {
        this.virtualTransformer = transformer
    }

    setEnumType(enumType: object): void {
        this.enumType = enumType
    }

    getEnumType(): object | undefined {
        return this.enumType
    }

    setTypeInfo(fn: TypeThunk | TypeResolver, options?: TypeOptions): void {
        this.typeFn = fn
        this.typeOptions = options
        this.boundType = undefined
    }

    /**
     * The class the field binds to: its static `@Type` target, otherwise the declared type.
     * A resolved target is cached; a thunk that cannot resolve yet is tried again next time.
     */
    getBoundType(): unknown {
        if (this.boundType !== undefined) return this.boundType
        const target = staticTypeTarget(this.typeFn)
        if (target !== undefined) this.boundType = target
        return target ?? this.type
    }

    getTypeFn(): TypeThunk | TypeResolver | undefined {
        return this.typeFn
    }

    getTypeOptions(): TypeOptions | undefined {
        return this.typeOptions
    }

    /**
     * Records that a decorator has been applied to this field.
     *
     * Entries are accumulated (not overwritten) so that rule checkers can spot
     * repeated applications of the same decorator.
     *
     * The `scope` distinguishes decorators applied directly to the field (`'self'`) from those passed as
     * arguments to a wrapping decorator like `@Each(...)` (`'each'`); without this split,
     * `@Body() @Each(Body())` would look like two source decorators on the same field.
     */
    pushAppliedDecorator(tag: AppliedDecorator, scope: DecoratorScope = 'self'): void {
        this.decoratorTags.push({ scope, tag })
    }

    getAppliedDecorators(scope: DecoratorScope = 'self'): readonly AppliedDecorator[] {
        return this.decoratorTags.filter(entry => entry.scope === scope).map(entry => entry.tag)
    }
}
