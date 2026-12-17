import { bindingCargo, Body, Default, getCargo } from '../../src'
import { makeMockReq, makeMockRes, makeNext } from './testUtils'

describe('@Default with array and object values', () => {
    function bind<D>(dto: new () => D): D {
        const req = makeMockReq({ body: {} })
        const next = makeNext()
        bindingCargo(dto)(req, makeMockRes(), next)
        expect(next).toHaveBeenCalledWith()
        return getCargo<D>(req)!
    }

    it('gives each request its own copy of an array default', () => {
        class TagsDto {
            @Body() @Default([]) tags!: string[]
        }
        bind(TagsDto).tags.push('leaked')

        expect(bind(TagsDto).tags).toEqual([])
    })

    it('gives each request its own copy of an object default, nested values included', () => {
        class FilterDto {
            @Body() @Default({ sort: { by: 'createdAt' }, ids: [1] }) filter!: { sort: { by: string }; ids: number[] }
        }
        const first = bind(FilterDto)
        first.filter.sort.by = 'title'
        first.filter.ids.push(2)

        expect(bind(FilterDto).filter).toEqual({ sort: { by: 'createdAt' }, ids: [1] })
    })

    it('copies dates and symbol keys inside an object default', () => {
        const tag = Symbol('tag')
        class RangeDto {
            @Body() @Default({ from: new Date(0), [tag]: ['a'] }) range!: { from: Date; [tag]: string[] }
        }
        const first = bind(RangeDto).range
        expect(first[tag]).toEqual(['a'])
        first.from.setFullYear(2000)
        first[tag].push('leaked')

        const second = bind(RangeDto).range
        expect(second.from).toEqual(new Date(0))
        expect(second[tag]).toEqual(['a'])
    })

    it('copies a default that refers to itself', () => {
        type Node = { self?: Node; list: unknown[] }
        const node: Node = { list: [] }
        node.self = node
        node.list.push(node.list)
        class GraphDto {
            @Body() @Default(node) graph!: Node
        }
        const first = bind(GraphDto).graph
        const second = bind(GraphDto).graph

        expect(first.self).toBe(first)
        expect(first.list[0]).toBe(first.list)
        expect(second).not.toBe(first)
        expect(second).not.toBe(node)
    })

    it('keeps class instances inside a default as they are', () => {
        class Point {
            constructor(public x: number) {}
        }
        const origin = new Point(0)
        class ShapeDto {
            @Body() @Default([origin]) points!: Point[]
        }

        expect(bind(ShapeDto).points[0]).toBe(origin)
    })
})
