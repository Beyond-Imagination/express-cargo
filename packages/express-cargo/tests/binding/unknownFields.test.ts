import {
    bindingCargo,
    Body,
    CargoBindingOptions,
    CargoValidationError,
    getCargo,
    Header,
    List,
    Optional,
    Params,
    Query,
    Type,
    UploadedFile,
    UploadedFiles,
    Virtual,
} from '../../src'
import { makeMockReq, makeMockRes, makeNext } from './testUtils'

function bind(cargoClass: new () => object, reqOptions: object, options: CargoBindingOptions | undefined = { unknownFields: 'reject' }) {
    const req = makeMockReq(reqOptions)
    const next = makeNext()
    bindingCargo(cargoClass, options)(req, makeMockRes(), next)

    const error: CargoValidationError | undefined = next.mock.calls[0][0]
    if (error && !(error instanceof CargoValidationError)) throw error
    return { req, errors: error?.errors.map(({ field, message }) => ({ field, message })) ?? [] }
}

const notAllowed = (path: string, key = path) => ({ field: path, message: `${key} is not allowed` })

describe('unknown field rejection', () => {
    class ItemDTO {
        @Body() name!: string
    }

    class OrderDTO {
        @Body('user_email') @Optional() email?: string
        @Body() @Optional() item?: ItemDTO
        @Body() @Optional() @List(ItemDTO) items?: ItemDTO[]
        @Query() @Optional() page?: number
    }

    it.each([{}, { unknownFields: 'ignore' }] as CargoBindingOptions[])('ignores undeclared fields with %j', options => {
        const { req, errors } = bind(OrderDTO, { body: { emial: 'a' }, query: { pgae: '1' } }, options)

        expect(errors).toEqual([])
        expect(getCargo<OrderDTO>(req)).not.toHaveProperty('emial')
    })

    it('ignores undeclared fields when no options are given', () => {
        const next = makeNext()
        bindingCargo(OrderDTO)(makeMockReq({ body: { emial: 'a' } }), makeMockRes(), next)

        expect(next).toHaveBeenCalledWith()
    })

    it('accepts a request with only declared fields', () => {
        const { errors } = bind(OrderDTO, { body: { user_email: 'a', item: { name: 'x' }, items: [{ name: 'y' }] }, query: { page: '1' } })

        expect(errors).toEqual([])
    })

    it('reports undeclared body and query fields', () => {
        const { errors } = bind(OrderDTO, { body: { emial: 'a' }, query: { pgae: '1' } })

        expect(errors).toEqual([notAllowed('emial'), notAllowed('pgae')])
    })

    it('matches the source key, not the property name', () => {
        expect(bind(OrderDTO, { body: { email: 'a' } }).errors).toEqual([notAllowed('email')])
    })

    it('does not accept a declared field from another source', () => {
        expect(bind(OrderDTO, { body: { page: 1 } }).errors).toEqual([notAllowed('page')])
    })

    it('reports nested fields with their full path', () => {
        const { errors } = bind(OrderDTO, { body: { item: { name: 'x', a: 1 }, items: [{ name: 'y' }, { name: 'z', b: 1 }] } })

        expect(errors).toEqual([notAllowed('item.a', 'a'), notAllowed('items[1].b', 'b')])
    })

    it('reports undeclared fields together with other field errors', () => {
        expect(bind(ItemDTO, { body: { nmae: 'x' } }).errors).toEqual([{ field: 'name', message: 'name is required' }, notAllowed('nmae')])
    })

    it('reports an own __proto__ key', () => {
        expect(bind(ItemDTO, { body: JSON.parse('{"name":"x","__proto__":{}}') }).errors).toEqual([notAllowed('__proto__')])
    })

    it('rejects input for a @Virtual field', () => {
        class VirtualDTO {
            @Body() price!: number
            @Virtual((obj: VirtualDTO) => obj.price * 2) total!: number
        }

        expect(bind(VirtualDTO, { body: { price: 1, total: 1 } }).errors).toEqual([notAllowed('total')])
    })

    it('accepts inherited fields', () => {
        class ChildDTO extends ItemDTO {
            @Body() size!: number
        }

        expect(bind(ChildDTO, { body: { name: 'x', size: 1 } }).errors).toEqual([])
    })

    it('does not check params, headers or session', () => {
        class SourcesDTO {
            @Params() id!: string
            @Header('x-key') key!: string
        }

        const { errors } = bind(SourcesDTO, { params: { id: '1', other: '2' }, headers: { 'x-key': 'k', host: 'h' }, session: { cookie: {} } })
        expect(errors).toEqual([])
    })

    it.each([undefined, 'text', Buffer.from('raw'), [1, 2]])('skips a body without named fields: %p', body => {
        class QueryDTO {
            @Query() q!: string
        }

        expect(bind(QueryDTO, { body, query: { q: 'a' } }).errors).toEqual([])
    })

    it('reports undeclared uploaded files', () => {
        class UploadDTO {
            @UploadedFile() avatar!: unknown
            @UploadedFiles() photos!: unknown[]
        }

        const files = [{ fieldname: 'avatar' }, { fieldname: 'photos' }, { fieldname: 'extra' }]
        expect(bind(UploadDTO, { files }).errors).toEqual([notAllowed('extra')])
    })

    describe('nested classes reading other sources', () => {
        class NodeDTO {
            @Query() @Optional() lang?: string
            @Body() @Optional() @Type(() => NodeDTO) child?: NodeDTO
        }

        class RootDTO {
            @Body() @Optional() @Type(() => NodeDTO) node?: NodeDTO
        }

        it('accepts a query field that only a nested body class declares', () => {
            expect(bind(RootDTO, { body: { node: { child: {} } }, query: { lang: 'ko' } }).errors).toEqual([])
        })

        it('reports an undeclared query field once', () => {
            expect(bind(RootDTO, { body: { node: { child: {} } }, query: { lnag: 'ko' } }).errors).toEqual([notAllowed('lnag')])
        })
    })

    describe('nested classes known without a static @Type', () => {
        class LangDTO {
            @Query() @Optional() lang?: string
        }

        class InferredDTO {
            @Body() @Optional() child?: LangDTO
        }

        class ResolverDTO {
            @Body() @Type((data: any) => (data ? LangDTO : LangDTO)) child!: object
        }

        class WrapperDTO {
            @Body() @Type((data: any) => (data ? ResolverDTO : ResolverDTO)) wrapper!: object
        }

        it.each([
            ['inferred from the declared type', InferredDTO, { child: {} }],
            ['inferred, with the nested value missing', InferredDTO, {}],
            ['returned by a resolver', ResolverDTO, { child: {} }],
            ['returned by a nested resolver', WrapperDTO, { wrapper: { child: {} } }],
        ])('accepts query fields of a class %s', (_, cargoClass, body) => {
            expect(bind(cargoClass, { body, query: { lang: 'ko' } }).errors).toEqual([])
            expect(bind(cargoClass, { body, query: { lnag: 'ko' } }).errors).toEqual([notAllowed('lnag')])
        })
    })

    describe('polymorphic fields', () => {
        class CircleDTO {
            @Body() radius!: number
        }

        class SquareDTO {
            @Body() side!: number
        }

        class ShapeDTO {
            @Body()
            @Type(() => CircleDTO, {
                discriminator: {
                    property: 'kind',
                    subTypes: [
                        { name: 'circle', value: CircleDTO },
                        { name: 'square', value: SquareDTO },
                    ],
                },
            })
            shape!: CircleDTO | SquareDTO
        }

        it('accepts the discriminator property and checks against the selected class', () => {
            expect(bind(ShapeDTO, { body: { shape: { kind: 'square', side: 1 } } }).errors).toEqual([])
            expect(bind(ShapeDTO, { body: { shape: { kind: 'square', side: 1, radius: 1 } } }).errors).toEqual([notAllowed('shape.radius', 'radius')])
        })

        it('checks the class returned by a resolver', () => {
            class ResolverDTO {
                @Body() @Type((data: any) => ('side' in data ? SquareDTO : CircleDTO)) shape!: CircleDTO | SquareDTO
            }

            expect(bind(ResolverDTO, { body: { shape: { side: 1 } } }).errors).toEqual([])
            expect(bind(ResolverDTO, { body: { shape: { side: 1, x: 1 } } }).errors).toEqual([notAllowed('shape.x', 'x')])
        })
    })
})
