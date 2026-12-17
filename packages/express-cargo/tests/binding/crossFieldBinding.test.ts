import {
    bindingCargo,
    Body,
    CargoValidationError,
    Default,
    List,
    Min,
    Optional,
    Request,
    Type,
    UploadedFile,
    Virtual,
    With,
    Without,
} from '../../src'
import { makeMockReq, makeMockRes, makeNext } from './testUtils'

function bind(cargoClass: any, options: Parameters<typeof makeMockReq>[0]) {
    const next = makeNext()
    bindingCargo(cargoClass)(makeMockReq(options), makeMockRes(), next)
    return next.mock.calls[0][0] as CargoValidationError | undefined
}

function messagesOf(error: CargoValidationError | undefined): string[] {
    return error ? error.errors.map(e => e.message) : []
}

class WithReferenceBelow {
    @Body() @Optional() @With('b') a?: string
    @Body() @Optional() b?: string
}

class WithReferenceAbove {
    @Body() @Optional() b?: string
    @Body() @Optional() @With('b') a?: string
}

class WithoutReferenceBelow {
    @Body() @Optional() @Without('phone') email?: string
    @Body() @Optional() phone?: string
}

class WithoutReferenceAbove {
    @Body() @Optional() phone?: string
    @Body() @Optional() @Without('phone') email?: string
}

describe('cross-field validator binding', () => {
    describe.each([
        ['below', WithReferenceBelow],
        ['above', WithReferenceAbove],
    ])('@With referencing a field declared %s', (_, cargoClass) => {
        it('passes when both fields are present', () => {
            expect(bind(cargoClass, { body: { a: 'x', b: 'y' } })).toBeUndefined()
        })

        it('fails when the referenced field is missing', () => {
            expect(messagesOf(bind(cargoClass, { body: { a: 'x' } }))).toEqual(['a requires b'])
        })
    })

    describe.each([
        ['below', WithoutReferenceBelow],
        ['above', WithoutReferenceAbove],
    ])('@Without referencing a field declared %s', (_, cargoClass) => {
        it('fails when both fields are present', () => {
            expect(messagesOf(bind(cargoClass, { body: { email: 'x', phone: 'y' } }))).toEqual(['email cannot exist with phone'])
        })

        it('passes when the referenced field is missing', () => {
            expect(bind(cargoClass, { body: { email: 'x' } })).toBeUndefined()
        })
    })

    it('sees a virtual field', () => {
        class WithVirtual {
            @Body() @Optional() @With('label') a?: string
            @Body() @Optional() b?: string
            @Virtual((dto: WithVirtual) => (dto.b ? `${dto.b}!` : undefined)) @Optional() label?: string
        }

        expect(bind(WithVirtual, { body: { a: 'x', b: 'y' } })).toBeUndefined()
        expect(messagesOf(bind(WithVirtual, { body: { a: 'x' } }))).toEqual(['a requires label'])
    })

    it('lets a request field see a source field', () => {
        class WithRequest {
            @Request(req => req.headers['x-token']) @Optional() @Without('password') token?: string
            @Body() @Optional() password?: string
        }

        expect(messagesOf(bind(WithRequest, { headers: { 'x-token': 't' }, body: { password: 'p' } }))).toEqual(['token cannot exist with password'])
    })

    it('treats an empty array as no value', () => {
        class WithArray {
            @Body() @Optional() @With('b') tags?: string[]
            @Body() @Optional() b?: string
        }

        expect(bind(WithArray, { body: { tags: [] } })).toBeUndefined()
        expect(messagesOf(bind(WithArray, { body: { tags: ['x'] } }))).toEqual(['tags requires b'])
    })

    it('skips the field when its own value failed to cast', () => {
        class WithNumber {
            @Body() @With('b') a!: number
            @Body() @Optional() b?: string
        }

        expect(messagesOf(bind(WithNumber, { body: { a: 'not-a-number' } }))).toEqual(['a must be a valid number'])
    })

    it('reports cross-field errors after the other errors of the object', () => {
        class Mixed {
            @Body() @With('b') @Min(3) a!: number
            @Body() @Min(3) c!: number
            @Body() @Optional() b?: string
        }

        expect(messagesOf(bind(Mixed, { body: { a: 1, c: 1 } }))).toEqual([
            expect.stringContaining('a'),
            expect.stringContaining('c'),
            'a requires b',
        ])
    })

    it('reports a nested object error under its path', () => {
        class Inner {
            @Body() @Optional() @With('b') a?: string
            @Body() @Optional() b?: string
        }
        class Outer {
            @Body() @Type(() => Inner) inner!: Inner
        }

        const error = bind(Outer, { body: { inner: { a: 'x' } } })
        expect(error?.errors.map(e => [e.field, e.message])).toEqual([['inner.a', 'a requires b']])
    })

    it('skips a missing field filled by @Default or @Optional', () => {
        class WithFallback {
            @Body() @Default('x') @With('b') a!: string
            @Body() @Optional() @With('b') c?: string
            @Body() @Optional() b?: string
        }

        expect(bind(WithFallback, { body: {} })).toBeUndefined()
    })

    it('runs when only some elements of the field failed to cast', () => {
        class WithNumbers {
            @Body() @List('number') @With('b') nums!: number[]
            @Body() @Optional() b?: string
        }

        expect(bind(WithNumbers, { body: { nums: ['1', 'x'] } })?.errors.map(e => [e.field, e.message])).toEqual([
            ['nums[1]', 'nums[1] must be a valid number'],
            ['nums', 'nums requires b'],
        ])
    })

    it('runs on an uploaded file field', () => {
        class WithFile {
            @UploadedFile() @Optional() @With('title') avatar?: unknown
            @Body() @Optional() title?: string
        }

        const file = { fieldname: 'avatar', originalname: 'me.png' }
        expect(bind(WithFile, { body: { title: 't' }, file } as object)).toBeUndefined()
        expect(messagesOf(bind(WithFile, { file } as object))).toEqual(['avatar requires title'])
    })

    it('runs for each element of a nested list', () => {
        class Item {
            @Body() @Optional() @With('b') a?: string
            @Body() @Optional() b?: string
        }
        class Order {
            @Body() @List(Item) items!: Item[]
        }

        const error = bind(Order, { body: { items: [{ a: 'x', b: 'y' }, { a: 'x' }] } })
        expect(error?.errors.map(e => [e.field, e.message])).toEqual([['items[1].a', 'a requires b']])
    })

    it('treats a referenced field that failed to cast as missing', () => {
        class WithNumber {
            @Body() @Optional() @With('b') a?: string
            @Body() @Optional() b?: number
        }

        expect(messagesOf(bind(WithNumber, { body: { a: 'x', b: 'abc' } }))).toEqual(['b must be a valid number', 'a requires b'])
    })

    it('treats 0 and false as no value', () => {
        class WithFalsy {
            @Body() @Optional() @With('b') a?: number
            @Body() @Optional() b?: boolean
        }

        expect(bind(WithFalsy, { body: { a: 0 } })).toBeUndefined()
        expect(messagesOf(bind(WithFalsy, { body: { a: 1, b: false } }))).toEqual(['a requires b'])
    })

    it('runs @With and @Without on the same field', () => {
        class WithBoth {
            @Body() @Optional() @With('b') @Without('c') a?: string
            @Body() @Optional() b?: string
            @Body() @Optional() c?: string
        }

        expect(bind(WithBoth, { body: { a: 'x', b: 'y' } })).toBeUndefined()
        expect(messagesOf(bind(WithBoth, { body: { a: 'x', c: 'z' } })).sort()).toEqual(['a cannot exist with c', 'a requires b'])
    })

    describe('a message function that throws', () => {
        const throwing = (): string => {
            throw new Error('boom')
        }

        it('is collected with the other errors on a virtual field', () => {
            class WithVirtualMessage {
                @Body() b!: string
                @Virtual(() => 'v') @With('b', throwing) label!: string
            }

            const error = bind(WithVirtualMessage, { body: {} })
            expect(error).toBeInstanceOf(CargoValidationError)
            expect(messagesOf(error)).toEqual(['b is required', 'Error while computing virtual field: boom'])
        })

        it('is collected with the other errors on a request field', () => {
            class WithRequestMessage {
                @Request(req => req.headers['x-token']) @With('b', throwing) token!: string
                @Body() b!: string
            }

            const error = bind(WithRequestMessage, { headers: { 'x-token': 't' }, body: {} })
            expect(error).toBeInstanceOf(CargoValidationError)
            expect(messagesOf(error)).toEqual(['b is required', 'Error while computing request transform field: boom'])
        })

        it('propagates from a source field', () => {
            class WithSourceMessage {
                @Body() @With('b', throwing) a!: string
                @Body() @Optional() b?: string
            }

            const error = bind(WithSourceMessage, { body: { a: 'x' } }) as unknown
            expect(error).not.toBeInstanceOf(CargoValidationError)
            expect((error as Error).message).toBe('boom')
        })
    })

    it('defers rules from another copy of express-cargo', () => {
        let OtherBody!: typeof Body
        let OtherOptional!: typeof Optional
        let OtherWith!: typeof With
        jest.isolateModules(() => {
            ;({ Body: OtherBody, Optional: OtherOptional, With: OtherWith } = require('../../src'))
        })
        expect(OtherWith).not.toBe(With)

        class FromOtherCopy {
            @OtherBody() @OtherOptional() @OtherWith('b') a?: string
            @OtherBody() @OtherOptional() b?: string
        }

        expect(bind(FromOtherCopy, { body: { a: 'x', b: 'y' } })).toBeUndefined()
    })
})
