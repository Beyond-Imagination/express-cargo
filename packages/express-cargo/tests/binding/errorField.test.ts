import {
    bindingCargo,
    Body,
    CargoFieldError,
    CargoValidationError,
    Each,
    getCargo,
    Header,
    List,
    ListMinSize,
    Min,
    MinLength,
    Optional,
    Query,
    Transform,
    Type,
    Virtual,
} from '../../src'
import { makeMockReq, makeMockRes, makeNext } from './testUtils'

class Item {
    @Body() @MinLength(3) sku!: string
    @Body() @Min(1) quantity!: number
}

class Customer {
    @Body() @MinLength(2) name!: string
    @Virtual((customer: Customer) => {
        if (customer.name === 'boom') throw new Error('cannot compute')
        return customer.name
    })
    label!: string
}

class OrderDTO {
    @Header('x-request-id') @MinLength(8) requestId!: string
    @Body() @Type(() => Customer) customer!: Customer
    @Body() @List(Item) @ListMinSize(2) items!: Item[]
    @Body() @Min(1) count!: number
    @Query() @Optional() @List('number') @Each(Min(1)) nums!: number[]
}

const validBody = () => ({
    customer: { name: 'Alice' },
    items: [
        { sku: 'abc', quantity: 1 },
        { sku: 'def', quantity: 2 },
    ],
    count: 1,
})
const validHeaders = { 'x-request-id': 'req-12345' }

function bindErrors(options: Parameters<typeof makeMockReq>[0]): { field: string; message: string }[] {
    const req = makeMockReq({ headers: validHeaders, ...options })
    const next = makeNext()
    bindingCargo(OrderDTO)(req, makeMockRes(), next)

    const err = next.mock.calls[0][0]
    expect(err).toBeInstanceOf(CargoValidationError)
    return (err as CargoValidationError).errors.map(e => ({ field: String(e.field), message: e.message }))
}

describe('error field naming', () => {
    it('prefixes validator errors inside nested objects and list elements with their path', () => {
        const body = validBody()
        body.customer.name = 'A'
        body.items[1] = { sku: 'x', quantity: 0 }

        const fields = bindErrors({ body }).map(e => e.field)

        expect(fields).toEqual(['customer.name', 'items[1].sku', 'items[1].quantity'])
    })

    it('uses the same path for missing-value and validator errors', () => {
        const body = validBody()
        delete (body.items[0] as Partial<Item>).sku
        body.items[1].sku = 'x'

        expect(bindErrors({ body }).map(e => e.field)).toEqual(['items[0].sku', 'items[1].sku'])
    })

    it('reports an aliased header under its source key whether it is missing or invalid', () => {
        expect(bindErrors({ body: validBody(), headers: {} }).map(e => e.field)).toEqual(['x-request-id'])
        expect(bindErrors({ body: validBody(), headers: { 'x-request-id': 'short' } }).map(e => e.field)).toEqual(['x-request-id'])
    })

    it('prefixes virtual field errors inside nested objects with their path', () => {
        const body = validBody()
        body.customer.name = 'boom'

        expect(bindErrors({ body })).toEqual([{ field: 'customer.label', message: 'Error while computing virtual field: cannot compute' }])
    })
})

describe('deeply nested lists', () => {
    class Leaf {
        @Body() @MinLength(2) code!: string
    }

    class Branch {
        @Body() @List(Leaf) leaves!: Leaf[]
        @Body() @Optional() @Type(() => Leaf) main?: Leaf
    }

    class TreeDTO {
        @Body() @List(Branch) branches!: Branch[]
    }

    const bind = (body: unknown) => {
        const req = makeMockReq({ body })
        const next = makeNext()
        bindingCargo(TreeDTO)(req, makeMockRes(), next)
        return { req, next }
    }

    it('reports each error under its full path, in binding order', () => {
        const { next } = bind({
            branches: [{ leaves: [{ code: 'ok' }, { code: 'a' }], main: { code: 'b' } }, { leaves: [1, {}] }, 'x'],
        })

        const error = next.mock.calls[0][0] as CargoValidationError
        expect(error.errors.map(fieldError => fieldError.field)).toEqual([
            'branches[0].leaves[1].code',
            'branches[0].main.code',
            'branches[1].leaves[0]',
            'branches[1].leaves[1].code',
            'branches[2]',
        ])
    })

    it('binds every list element from its own value into its own instance', () => {
        const { req, next } = bind({ branches: [{ leaves: [{ code: 'aa' }, { code: 'bb' }] }, { leaves: [{ code: 'cc' }] }] })

        expect(next).toHaveBeenCalledWith()
        const dto = getCargo<TreeDTO>(req)
        expect(dto.branches.map(branch => branch.leaves.map(leaf => leaf.code))).toEqual([['aa', 'bb'], ['cc']])
        expect(dto.branches[0].leaves[0]).toBeInstanceOf(Leaf)
        expect(dto.branches[0].leaves[0]).not.toBe(dto.branches[0].leaves[1])
    })
})

describe('cast failures', () => {
    it('reports a failed number cast once instead of repeating it for each validator', () => {
        expect(bindErrors({ body: { ...validBody(), count: 'abc' } })).toEqual([{ field: 'count', message: 'count must be a valid number' }])
    })

    it('reports a failed element cast once instead of repeating it for @Each', () => {
        expect(bindErrors({ body: validBody(), query: { nums: ['1', 'x'] } })).toEqual([
            { field: 'nums[1]', message: 'nums[1] must be a valid number' },
        ])
    })

    it('keeps list-level validator errors when an element fails', () => {
        const fields = bindErrors({ body: { ...validBody(), items: [{ sku: 'x', quantity: 1 }] } }).map(e => e.field)

        expect(fields).toEqual(expect.arrayContaining(['items[0].sku', 'items']))
    })

    it('reports cast errors as plain CargoFieldError instances', () => {
        const req = makeMockReq({ headers: validHeaders, body: { ...validBody(), count: 'abc' } })
        const next = makeNext()
        bindingCargo(OrderDTO)(req, makeMockRes(), next)

        expect((next.mock.calls[0][0] as CargoValidationError).errors).toStrictEqual([new CargoFieldError('count', 'count must be a valid number')])
    })

    it('skips the transformer when casting fails instead of passing it undefined', () => {
        class TransformedDTO {
            @Body() @Transform((value: number) => Number(value.toFixed(1))) ratio!: number
            @Body() @Type(() => Item) @Transform((item: Item) => ({ ...item, sku: item.sku.toUpperCase() })) item!: Item
        }

        const req = makeMockReq({ body: { ratio: 'abc', item: 'str' } })
        const next = makeNext()
        bindingCargo(TransformedDTO)(req, makeMockRes(), next)

        const err = next.mock.calls[0][0]
        expect(err).toBeInstanceOf(CargoValidationError)
        expect((err as CargoValidationError).errors.map(e => e.field)).toEqual(['ratio', 'item'])
    })
})

describe('nested object values', () => {
    it.each([
        ['a string', 'str'],
        ['a number', 1],
        ['an array', []],
    ])('rejects %s for a @Type field', (_label, customer) => {
        expect(bindErrors({ body: { ...validBody(), customer } })).toEqual([{ field: 'customer', message: 'customer must be an object' }])
    })

    it('rejects list elements that are not objects', () => {
        const body = { ...validBody(), items: [1, null, [], { sku: 'abc', quantity: 1 }] }

        expect(bindErrors({ body }).map(e => e.field)).toEqual(['items[0]', 'items[1]', 'items[2]'])
    })

    it('passes the raw value of a rejected list element to @Each instead of undefined', () => {
        class TaggedDTO {
            @Body() @List(Item) @Each((item: Item) => item.toString().length > 0) items!: Item[]
        }

        const req = makeMockReq({ body: { items: [1] } })
        const next = makeNext()
        bindingCargo(TaggedDTO)(req, makeMockRes(), next)

        const err = next.mock.calls[0][0]
        expect(err).toBeInstanceOf(CargoValidationError)
        expect((err as CargoValidationError).errors.map(e => ({ field: e.field, message: e.message }))).toEqual([
            { field: 'items[0]', message: 'items[0] must be an object' },
        ])
    })

    it('rejects an array for a polymorphic @Type field whose design type is a union', () => {
        class Photo {
            @Body() url!: string
        }
        class Video {
            @Body() length!: number
        }
        class PostDTO {
            @Body() @Type((data: any) => (data?.length !== undefined ? Video : Photo)) content!: Photo | Video
        }

        const req = makeMockReq({ body: { content: [] } })
        const next = makeNext()
        bindingCargo(PostDTO)(req, makeMockRes(), next)

        const err = next.mock.calls[0][0] as CargoValidationError
        expect(err.errors.map(e => ({ field: e.field, message: e.message }))).toEqual([{ field: 'content', message: 'content must be an object' }])
    })

    it('passes primitives and arrays through to @Transform when the class only comes from the property type', () => {
        class Money {
            constructor(readonly amount: unknown) {}
        }
        class PriceDTO {
            @Body() @Transform((value: any) => new Money(value)) price!: Money
            @Body() @Transform((value: any) => new Money(value)) prices!: Money
        }

        const req = makeMockReq({ body: { price: 100, prices: [1, 2] } })
        const next = makeNext()
        bindingCargo(PriceDTO)(req, makeMockRes(), next)

        expect(next).toHaveBeenCalledWith()
        const dto = getCargo<PriceDTO>(req)
        expect(dto.price).toEqual(new Money(100))
        expect(dto.prices).toEqual(new Money([1, 2]))
    })
})

describe('primitive casting of non-primitive values', () => {
    class Tag {
        @Body() @MinLength(3) label!: string
    }

    class PrimitiveDTO {
        @Body() @MinLength(3) name!: string
        @Query() active!: boolean
        @Body() @Optional() @List(Tag) tags?: Tag[]
    }

    const bindPrimitive = (body: unknown, query: unknown) => {
        const req = makeMockReq({ body, query })
        const next = makeNext()
        bindingCargo(PrimitiveDTO)(req, makeMockRes(), next)
        return { req, next }
    }
    const errorsOf = (next: ReturnType<typeof makeNext>) =>
        (next.mock.calls[0][0] as CargoValidationError).errors.map(e => ({ field: String(e.field), message: e.message }))

    it('rejects an object for a string field instead of stringifying it', () => {
        const { next } = bindPrimitive({ name: { a: 1 } }, { active: 'true' })
        expect(errorsOf(next)).toEqual([{ field: 'name', message: 'name must be a string' }])
    })

    it('rejects an object for a string field inside a list element under its full path', () => {
        const { next } = bindPrimitive({ name: 'abc', tags: [{ label: 'ok1' }, { label: {} }] }, { active: 'true' })
        expect(errorsOf(next)).toEqual([{ field: 'tags[1].label', message: 'label must be a string' }])
    })

    it.each([
        ['an array', ['true', 'false']],
        ['an object', { a: '1' }],
    ])('rejects %s for a boolean field', (_name, active) => {
        const { next } = bindPrimitive({ name: 'abc' }, { active })
        expect(errorsOf(next)).toEqual([{ field: 'active', message: 'active must be a boolean' }])
    })

    it('still casts primitive values', () => {
        const { req, next } = bindPrimitive({ name: 12345 }, { active: 'true' })
        expect(next).toHaveBeenCalledWith()
        const dto = getCargo<PrimitiveDTO>(req)
        expect(dto.name).toBe('12345')
        expect(dto.active).toBe(true)
    })
})

describe('primitive casting of arrays', () => {
    class Profile {
        @Body() birth!: Date
    }

    class ArrayInputDTO {
        @Query() @Optional() name?: string
        @Query() @Optional() page?: number
        @Query() @Optional() since?: Date
        @Body() @Optional() @Type(() => Profile) profile?: Profile
        @Body() @Optional() @List(String) tags?: string[]
        @Query() @Optional() @Transform((value: string | string[]) => (Array.isArray(value) ? value[0] : value).toUpperCase()) code?: string
        @Query() @Optional() @Type(() => Date) nullableSince?: Date | null
        @Query() @Optional() @Transform((value: unknown) => value) flag?: boolean
    }

    const bindArrays = (query: unknown, body: unknown = {}) => {
        const req = makeMockReq({ query, body })
        const next = makeNext()
        bindingCargo(ArrayInputDTO)(req, makeMockRes(), next)
        return { req, next }
    }
    const errorsOf = (next: ReturnType<typeof makeNext>) =>
        (next.mock.calls[0][0] as CargoValidationError).errors.map(e => ({ field: String(e.field), message: e.message }))

    it.each([
        ['string', 'name', ['a', 'b'], 'name must be a string'],
        ['number', 'page', ['1', '2'], 'page must be a valid number'],
        ['date', 'since', ['2026-01-01', '2026-02-01'], 'since must be a valid date'],
    ])('rejects an array for a %s field, such as a repeated query key', (_type, field, value, message) => {
        const { next } = bindArrays({ [field]: value })
        expect(errorsOf(next)).toEqual([{ field, message }])
    })

    it('rejects an array for a date field inside a nested DTO under its full path', () => {
        const { next } = bindArrays({}, { profile: { birth: ['2026-01-01'] } })
        expect(errorsOf(next)).toEqual([{ field: 'profile.birth', message: 'birth must be a valid date' }])
    })

    it('rejects an array element given to a primitive list element under its index', () => {
        const { next } = bindArrays({}, { tags: ['ok', ['nested']] })
        expect(errorsOf(next)).toEqual([{ field: 'tags[1]', message: 'tags[1] must be a string' }])
    })

    it('passes an array to the transformer of a primitive field, so it can pick or join values as before', () => {
        const { req, next } = bindArrays({ code: ['a', 'b'] })
        expect(next).toHaveBeenCalledWith()
        expect(getCargo<ArrayInputDTO>(req)!.code).toBe('A')
    })

    it('still rejects an array for a boolean field with a transformer, as it always did', () => {
        const { next } = bindArrays({ flag: ['true', 'false'] })
        expect(errorsOf(next)).toEqual([{ field: 'flag', message: 'flag must be a boolean' }])
    })

    it('rejects an array for a nullable field typed with @Type, with the type cast error', () => {
        const { next } = bindArrays({ nullableSince: ['2026-01-01', '2026-02-01'] })
        expect(errorsOf(next)).toEqual([{ field: 'nullableSince', message: 'nullableSince must be a valid date' }])
    })

    it('still binds single values and primitive lists', () => {
        const { req, next } = bindArrays({ name: 'abc', page: '2', since: '2026-01-01', code: 'xy' }, { tags: ['a', 'b'] })
        expect(next).toHaveBeenCalledWith()
        const dto = getCargo<ArrayInputDTO>(req)
        expect(dto.name).toBe('abc')
        expect(dto.page).toBe(2)
        expect(dto.since).toEqual(new Date('2026-01-01'))
        expect(dto.tags).toEqual(['a', 'b'])
        expect(dto.code).toBe('XY')
    })
})

describe('casting the result of @Transform on an array', () => {
    const first = (value: unknown) => (Array.isArray(value) ? value[0] : value)

    class PickDTO {
        @Query() @Optional() @Min(1) @Transform(first) page?: number
        @Query() @Optional() @Transform(first) since?: Date
        @Query() @Optional() @Transform((value: unknown) => (Array.isArray(value) ? value.join(',') : value)) tags?: string
        @Query() @Optional() @Transform((value: unknown) => value) kept?: number
        @Query() @Optional() @Transform((value: unknown) => String(value)) label?: number
    }

    const bindPick = (query: unknown) => {
        const req = makeMockReq({ query })
        const next = makeNext()
        bindingCargo(PickDTO)(req, makeMockRes(), next)
        return { req, next }
    }
    const errorsOf = (next: ReturnType<typeof makeNext>) =>
        (next.mock.calls[0][0] as CargoValidationError).errors.map(e => ({ field: String(e.field), message: e.message }))

    it('casts a value picked from a repeated query key to the field type', () => {
        const { req, next } = bindPick({ page: ['3', '4'], since: ['2026-01-01', '2026-02-01'] })
        expect(next).toHaveBeenCalledWith()
        const dto = getCargo<PickDTO>(req)
        expect(dto.page).toBe(3)
        expect(dto.since).toEqual(new Date('2026-01-01'))
    })

    it('reports the cast error, not the validators, when the picked value does not cast', () => {
        const { next } = bindPick({ page: ['abc', '4'], since: ['soon'] })
        expect(errorsOf(next)).toEqual([
            { field: 'page', message: 'page must be a valid number' },
            { field: 'since', message: 'since must be a valid date' },
        ])
    })

    it('runs the validators on the cast value', () => {
        const { next } = bindPick({ page: ['0', '4'] })
        expect(errorsOf(next)).toEqual([{ field: 'page', message: 'page must be >= 1' }])
    })

    it('keeps a joined string', () => {
        const { req, next } = bindPick({ tags: ['a', 'b'] })
        expect(next).toHaveBeenCalledWith()
        expect(getCargo<PickDTO>(req)!.tags).toBe('a,b')
    })

    it('rejects an array left by the transformer of a primitive field', () => {
        const { next } = bindPick({ kept: ['1', '2'] })
        expect(errorsOf(next)).toEqual([{ field: 'kept', message: 'kept must be a valid number' }])
    })

    it('does not cast the result again for a single value, which was cast before the transform', () => {
        const { req, next } = bindPick({ page: '5', label: '7' })
        expect(next).toHaveBeenCalledWith()
        const dto = getCargo<PickDTO>(req)
        expect(dto.page).toBe(5)
        expect(dto.label).toBe('7')
    })
})
