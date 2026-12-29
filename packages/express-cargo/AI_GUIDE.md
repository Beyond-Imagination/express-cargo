# express-cargo — Guide for AI Coding Assistants

This file ships inside the `express-cargo` npm package. It is written for AI coding assistants (and humans) that generate code using this library.
Everything below is checked against the package's real exports. **Do not use any decorator or function that is not listed here.**

Full documentation: https://beyond-imagination.github.io/express-cargo/

## What it is

express-cargo is Express middleware that binds request data (body, query, params, headers, session, uploaded files) onto a **class instance**, casts each field to its declared TypeScript type, and validates it with decorators. All field errors are collected into a single `CargoValidationError`.

It is **not** class-validator, class-transformer or NestJS. Their decorators and helpers do not exist here (see [Common mistakes](#common-mistakes)).

## Required setup

1. Install: `npm install express-cargo reflect-metadata`
2. `tsconfig.json`:

    ```json
    {
        "compilerOptions": {
            "experimentalDecorators": true,
            "emitDecoratorMetadata": true
        }
    }
    ```

3. `import 'reflect-metadata'` as the **first line** of the application entry point.
4. Register a body parser (`express.json()` / `express.urlencoded()`) before routes that use `@Body`. For files, run a multipart parser (multer by default) before `bindingCargo`.
5. Node.js >= 20.

## Canonical example

```typescript
import 'reflect-metadata'
import express, { NextFunction, Request, Response } from 'express'
import {
    Body,
    CargoValidationError,
    Default,
    Email,
    List,
    Max,
    Min,
    MinLength,
    Optional,
    Params,
    Query,
    Type,
    bindingCargo,
    getCargo,
    setCargoErrorHandler,
} from 'express-cargo'

class Address {
    @Body()
    @MinLength(1)
    city!: string

    @Body()
    @Optional()
    zipCode?: string
}

class CreateUserRequest {
    @Body()
    @MinLength(3, 'name must be at least 3 characters')
    name!: string

    @Body()
    @Email()
    email!: string

    @Body()
    @Min(0)
    @Max(150)
    age!: number

    @Body()
    @Optional()
    @Type(() => Address)
    address?: Address

    @Body()
    @Default([])
    @List(String)
    tags!: string[]
}

class ListUsersRequest {
    @Query()
    @Default(1)
    @Min(1)
    page!: number

    @Query('page_size')
    @Default(20)
    @Max(100)
    pageSize!: number
}

class GetUserRequest {
    @Params('id')
    @Min(1)
    id!: number
}

const app = express()
app.use(express.json())

// Optional: turn validation failures into a 400 response.
setCargoErrorHandler((err: CargoValidationError, req: Request, res: Response, next: NextFunction) => {
    res.status(400).json({
        message: err.message,
        errors: err.errors.map(e => ({ field: String(e.field), message: e.message })),
    })
})

app.post('/users', bindingCargo(CreateUserRequest), (req, res) => {
    const body = getCargo<CreateUserRequest>(req)
    res.status(201).json(body)
})

app.get('/users', bindingCargo(ListUsersRequest), (req, res) => {
    const { page, pageSize } = getCargo<ListUsersRequest>(req)
    res.json({ page, pageSize })
})

app.get('/users/:id', bindingCargo(GetUserRequest), (req, res) => {
    const { id } = getCargo<GetUserRequest>(req) // already a number
    res.json({ id })
})
```

## Rules to follow

- **Every field needs exactly one "kind" decorator**: a source decorator (`@Body`, `@Query`, `@Params`/`@Uri`, `@Header`, `@Session`, `@UploadedFile`, `@UploadedFiles`), or `@Request`, or `@Virtual`. This applies to fields of nested classes too: **use the same source decorator as the parent field**, and it reads relative to the nested value. A nested class under `@Body()` uses `@Body()`; one under `@Query()` uses `@Query()`. A different source in the child (e.g. `@Body()` under a `@Query()` parent) reads the top-level request instead, without an error.
- **Use the definite-assignment `!`** on required fields (`name!: string`) and `?` on optional ones, so the class compiles under `strict`.
- **Declare a real type on every field.** Casting is driven by `emitDecoratorMetadata`: `string`, `number`, `boolean`, `Date`, a class, or an array. `interface` and `type` aliases are erased at runtime; use a **class** plus `@Type(() => Class)` for nested objects.
- **Fields are required by default.** A missing (`undefined`/`null`) field fails with `<field> is required` unless it has `@Optional()` (binds `null`, skips its validators) or `@Default(value)`. Never apply both `@Optional` and `@Default` to one field.
- **Undeclared request fields are ignored by default.** `bindingCargo(Class, { unknownFields: 'reject' })` reports undeclared body, query and uploaded file fields, nested ones included, as `<field> is not allowed`. A key read only inside a `@Request` function or a `@Type` resolver counts as undeclared; a `@Type` `discriminator` property does not.
- **Arrays need an element type**: `@List(String)` / `@List('number')` / `@List(ItemClass)`, or `@Type(() => ItemClass)` for arrays of nested objects. Use only one of `@Type`, `@List`, `@Enum` per field.
- **Validate array elements with `@Each(...)`**, which wraps validator decorators or predicate functions: `@Each(MinLength(2), Max(10))`, `@Each(v => v !== '')`.
- **Register `bindingCargo(Class)` on the route, then read with `getCargo<Class>(req)`.** Do not read `req.body`/`req.query` directly in the handler.
- **Schema mistakes fail at startup.** `bindingCargo()` checks the class and every nested class when the route is registered and throws `CargoSchemaError` listing every violation. Treat that error as a bug in the DTO, not as a runtime condition to catch. The one exception is a class returned by a `@Type` resolver function `(data) => Class`, which is only known at request time and is checked the first time it is bound.
- **Every validator except `@Each` takes an optional custom message as its last argument**: a string or `(property, value) => string`.
- **Keep request classes and routers in separate files**: request classes in `requests/<domain>.ts`, routes in `routes/<domain>.ts` with `express.Router()`, and `app.ts` only wires them together. See [Project layout](#project-layout).

## Casting behavior

| Declared type | Accepted input | Result / error |
|---|---|---|
| `string` | any primitive | `String(value)`; objects/arrays → `<field> must be a string` |
| `number` | number or numeric string | `Number(value)`; `NaN` or blank string → `<field> must be a valid number` |
| `boolean` | anything primitive | `true` only for `true` or `'true'`; **everything else becomes `false` without an error** (`'1'`, `'yes'`, `'maybe'` included). Objects/arrays → `<field> must be a boolean`. To reject non-boolean input, see [Strict boolean](#strict-boolean) |
| `Date` | ISO string, timestamp, `Date` | `Date`; invalid → `<field> must be a valid date` |
| `Temporal.*` | ISO string (some accept objects) | Node.js 26+ only; see the Temporal docs |
| class (with `@Type`) | object | bound recursively; non-object → `<field> must be an object` |
| array | array | each element cast; non-array → `<field> must be an array` |
| union (`boolean \| string`), `any`, `unknown`, `object` | anything | **not cast**: emitted as `Object`, so the raw value is kept as-is |

A repeated query key (`?id=1&id=2`) arrives as an array. A string, number, or date-like field rejects the array unless it has `@Transform`. With `@Transform`, the callback receives the raw array, and its non-nullish result is cast to the field's type before validation. A `boolean` field always rejects array input before the callback runs, even with `@Transform`. For example, if a `number` field's transform picks `'1'` from `['1', '2']`, the bound value is the number `1`.

Errors inside nested objects carry the full path in `field` (e.g. `address.city`, `items[2].price`), while `message` names only the leaf key (`city is required`). Use `field` when building an error response.

`field` and the default `message` can name a field differently:

- `@Header('x-api-key') apiKey` → `field: 'x-api-key'`, message `apiKey must be at least 16 characters`. `field` is the source key, the message uses the property name.
- `@Each(MinLength(2))` on `tags` → `field: 'tags[1]'`, message `tags must be at least 2 characters`. The message names the array, not the element.
- `@MinDate`/`@MaxDate` default messages print the date with `Date.toString()` in the server's local time zone (`Wed Jan 01 2020 09:00:00 GMT+0900 ...`). Pass a custom message if clients see it.

If the exact text matters to clients, pass a custom message to the validator. Do not depend on the order of errors within one field.

Each request is bound in three passes: `@Request` fields first, then source fields, then `@Virtual` fields (which see every field from the first two passes).

Per source field: missing check on the raw value (`@Optional`/`@Default`) → cast → `@Transform` → validators. The transform result is not cast again in this normal path. For array input to a string, number, or date-like field with `@Transform`, the order is missing check → `@Transform` on the raw array → cast the non-nullish result → validators.

- When a field is missing, its validators are skipped, including when `@Default` supplies the value: `@Default(0) @Min(5)` binds `0` without error. Pick a default that is valid on its own.
- A `@Request(fn)` result is **not** cast: `@Request(req => req.headers['x-n'])` declared as `number` still holds the string `'5'`. Convert inside `fn` if you need another type.

## API reference

### Middleware and access

| Export | Signature | Notes |
|---|---|---|
| `bindingCargo` | `bindingCargo(Class, options?): RequestHandler` | Binds, casts, validates; on success stores the instance and calls `next()`. On failure calls the registered error handler, or `next(err)`. `options.unknownFields`: `'ignore'` (default) or `'reject'`. |
| `getCargo` | `getCargo<T>(req): T` | Returns the bound instance. Throws if `bindingCargo` did not run on the route. |
| `setCargoErrorHandler` | `setCargoErrorHandler((err, req, res, next) => void)` | Global handler for `CargoValidationError`. Default: `next(err)`. |
| `getCargoErrorHandler` | `getCargoErrorHandler()` | Returns the current handler. |
| `setCargoFileLocator` | `setCargoFileLocator((req) => Record<string, File[]>)` | Only for non-multer upload parsers. |
| `getCargoFileLocator` | `getCargoFileLocator()` | Returns the current locator. |

### Errors

| Export | Shape |
|---|---|
| `CargoValidationError` | `extends Error`; `message: 'Cargo validation failed'`, `errors: CargoFieldError[]` |
| `CargoFieldError` | `{ name, field: string \| symbol, message: string }` |
| `CargoTransformFieldError` | `extends CargoFieldError`; a `@Request`, `@Virtual`, or `@Transform` function that threw. The original thrown value is available as a non-enumerable `cause` |
| `CargoSchemaError` | thrown by `bindingCargo()` at registration; `violations: { cargoClass, field, message }[]` |

### Source decorators (pick exactly one per field)

`key` defaults to the property name.

| Decorator | Reads from |
|---|---|
| `@Body(key?)` | `req.body` |
| `@Query(key?)` | `req.query` |
| `@Params(key?)` / `@Uri(key?)` | `req.params` (`Uri` is an alias) |
| `@Header(key?)` | `req.headers` — use the **lowercase** header name, e.g. `@Header('x-api-key')` |
| `@Session(key?)` | `req.session` |
| `@UploadedFile(key?)` | a single uploaded file (multer `req.file`/`req.files`), bound as-is. Check MIME type or size with `@Validate(file => ...)` |
| `@UploadedFiles(key?)` | all files for a field name, as an array |

### Computed fields (instead of a source decorator)

| Decorator | Purpose |
|---|---|
| `@Request(req => value)` | Value computed from the Express request, e.g. `@Request(req => req.ip)`. The result is not cast to the declared type |
| `@Virtual(obj => value)` | Value computed from other bound fields of the same instance |

### Missing-value handling (at most one)

| Decorator | When the field is missing |
|---|---|
| `@Optional()` | bound to `null`; validators skipped |
| `@Default(value)` | bound to `value`, without running validators (`0`, `''`, `false` count as present) |

### Type helpers (at most one)

| Decorator | Purpose |
|---|---|
| `@Type(() => Class)` | Nested object or array of nested objects |
| `@Type(data => data.kind === 'a' ? A : B)` | Polymorphic resolution from the raw value |
| `@Type(() => Base, { discriminator: { property, subTypes: [{ name, value }] } })` | Discriminator-based polymorphism. A value not in `subTypes` binds as `Base` **without an error** (subclass fields are dropped); add `@OneOf([...names])` to the property on `Base` to reject it |
| `@List(elementType)` | Array element type: `String`, `Number`, `Boolean`, `Date`, a class, or `'string' \| 'number' \| 'boolean' \| 'date'` (plus Temporal names on Node.js 26+) |
| `@Enum(EnumObject, message?)` | Accepts enum keys or values and converts to the enum value. Cannot be combined with `@Transform` |

### Transform

| Decorator | Purpose |
|---|---|
| `@Transform(value => newValue)` | Runs before validation, normally after casting. For array input to a string, number, or date-like field, it runs before casting the result. `boolean` fields reject array input without running the transform. If it throws, a `CargoTransformFieldError` is collected and that field's validators are skipped. Not allowed on file fields or with `@Enum` |

### Validators — numbers

`@Min(n)`, `@Max(n)`, `@Range(min, max)`

### Validators — strings

`@MinLength(n)`, `@MaxLength(n)`, `@Length(n)` (exact length), `@Contains(text)`, `@Prefix(text)`, `@Suffix(text)`, `@Regexp(/re/)`, `@Email()`, `@Alpha()`, `@Alphanumeric()`, `@IsUppercase()`, `@IsLowercase()`, `@Uuid(version?)` (`'v1' | 'v3' | 'v4' | 'v5' | 'all'`), `@IsJwt()`, `@IsPhoneNumber(region?)`, `@IsTimeZone()`, `@IsHexColor()`, `@IsHexadecimal()`, `@IsHash(algorithm)` (`'md5' | 'sha1' | 'sha256' | 'sha384' | 'sha512' | 'crc32' | 'crc32b'`), `@IsUrl(options?)`

### Validators — comparison and booleans

`@Equal(value)`, `@NotEqual(value)`, `@OneOf([...values])`, `@IsTrue()`, `@IsFalse()`, `@Validate(value => boolean)` (custom; `value` is typed `unknown`, so narrow or cast it; also allowed on `@UploadedFile`/`@UploadedFiles` fields)

### Validators — dates

`@MinDate(date | () => date)`, `@MaxDate(date | () => date)` (`Date` or Temporal), `@MinDuration(...)`, `@MaxDuration(...)` (Temporal.Duration, Node.js 26+)

### Validators — arrays

`@ListMinSize(n)`, `@ListMaxSize(n)`, `@ListContains([...values], comparator?)`, `@ListNotContains([...values], comparator?)`, `@Each(...validatorsOrPredicates)`

`@Each` may wrap only validators (and plain predicate functions); it rejects source, missing-value, transform and type-helper decorators.

### Validators — cross-field

`@With('otherField')` (if this field has a value, `otherField` must too), `@Without('otherField')` (if this field has a value, `otherField` must not). The referenced field must exist on the same class.

**Declare the referenced field above the decorated field.** These validators read the sibling's bound value, and only fields declared earlier have been bound when they run. If `otherField` is declared below, `@With` always fails and `@Without` never fails.

### Exported types

`ClassConstructor`, `ArrayElementType`, `ArrayComparator`, `CargoErrorMessage`, `TypedPropertyDecorator`, `TypeThunk`, `TypeResolver`, `TypeOptions`, `DiscriminatorOptions`, `UuidVersion`, `HashAlgorithm`, `IsUrlOptions`, `TemporalLike`, `TemporalDurationLike`, `CargoErrorHandler`, `CargoFile`, `CargoFileLocator`

## Recipes

### Project layout

Put request classes and routers in separate files, one pair per domain:

```text
src/
├── app.ts            # express(), parsers, error handler, mounts routers
├── requests/
│   ├── users.ts      # request classes for /users
│   └── bookings.ts
└── routes/
    ├── users.ts      # express.Router() for /users
    └── bookings.ts
```

```typescript
// src/requests/users.ts
import { Body, Email, MinLength, Params, Uuid } from 'express-cargo'

export class CreateUserRequest {
    @Body()
    @MinLength(3)
    name!: string

    @Body()
    @Email()
    email!: string
}

export class GetUserRequest {
    @Params()
    @Uuid()
    userId!: string
}
```

```typescript
// src/routes/users.ts
import { Router } from 'express'
import { bindingCargo, getCargo } from 'express-cargo'
import { CreateUserRequest, GetUserRequest } from '../requests/users'

export const usersRouter = Router()

usersRouter.post('/', bindingCargo(CreateUserRequest), (req, res) => {
    res.status(201).json(getCargo<CreateUserRequest>(req))
})

usersRouter.get('/:userId', bindingCargo(GetUserRequest), (req, res) => {
    const { userId } = getCargo<GetUserRequest>(req)
    res.json({ userId })
})
```

```typescript
// src/app.ts
import 'reflect-metadata'
import express, { NextFunction, Request, Response } from 'express'
import { CargoValidationError, setCargoErrorHandler } from 'express-cargo'
import { bookingsRouter } from './routes/bookings'
import { usersRouter } from './routes/users'

export const app = express()
app.use(express.json())

setCargoErrorHandler((err: CargoValidationError, req: Request, res: Response, next: NextFunction) => {
    res.status(400).json({ errors: err.errors.map(e => ({ field: String(e.field), message: e.message })) })
})

app.use('/users', usersRouter)
app.use('/events/:eventId/bookings', bookingsRouter)
```

A router mounted on a path with parameters (`/events/:eventId/bookings`) must be created with `Router({ mergeParams: true })`. Otherwise `req.params.eventId` is empty inside it and a `@Params('eventId')` field fails with `eventId is required`.

### Polymorphic body with a discriminator

```typescript
class Shape {
    @Body()
    @OneOf(['circle', 'square']) // otherwise an unknown kind binds as a plain Shape without an error
    kind!: string
}

class Circle extends Shape {
    @Body()
    @Min(0)
    radius!: number
}

class Square extends Shape {
    @Body()
    @Min(0)
    side!: number
}

class DrawRequest {
    @Body()
    @Type(() => Shape, {
        discriminator: {
            property: 'kind',
            subTypes: [
                { name: 'circle', value: Circle },
                { name: 'square', value: Square },
            ],
        },
    })
    shapes!: Shape[]
}
```

### Header, request and virtual fields

```typescript
class AuthedRequest {
    @Header('x-api-key')
    @MinLength(10)
    apiKey!: string

    @Request(req => req.ip)
    clientIp!: string

    @Body()
    firstName!: string

    @Body()
    lastName!: string

    @Virtual((obj: AuthedRequest) => `${obj.firstName} ${obj.lastName}`)
    fullName!: string
}
```

### Array elements and mutual exclusion

```typescript
class SearchRequest {
    @Query()
    @Optional()
    @Transform((v: string) => v.trim())
    keyword?: string

    @Body()
    @List(String)
    @ListMaxSize(5)
    @Each(MinLength(2))
    tags!: string[]

    // `phone` is declared first: @With/@Without only see fields declared above them.
    @Body()
    @Optional()
    phone?: string

    @Body()
    @Optional()
    @Without('phone')
    email?: string
}
```

### Strict boolean

A `boolean` field turns any unexpected value into `false`. To accept only `true`/`false` (and `'true'`/`'false'` from query strings or forms), declare a union so casting is skipped, then normalize and validate:

```typescript
const toBoolean = (v: boolean | string) => (v === true || v === 'true' ? true : v === false || v === 'false' ? false : v)

class SettingsRequest {
    @Query()
    @Default(false)
    @Transform(toBoolean)
    @Validate(v => typeof v === 'boolean', 'free must be true or false')
    free!: boolean | string
}
```

### Fields that must not be echoed

There is no decorator to exclude a field from the bound instance. Remove it in the handler before responding:

```typescript
app.post('/users', bindingCargo(CreateUserRequest), (req, res) => {
    const { password, ...user } = getCargo<CreateUserRequest>(req)
    res.status(201).json(user)
})
```

### File upload (multer)

```typescript
import multer from 'multer'

const upload = multer()

class UploadRequest {
    @UploadedFile('avatar')
    @Validate(f => ['image/png', 'image/jpeg'].includes((f as Express.Multer.File).mimetype), 'avatar must be PNG or JPEG')
    @Validate(f => (f as Express.Multer.File).size <= 2 * 1024 * 1024, 'avatar must be at most 2 MB')
    avatar!: Express.Multer.File

    @Body()
    title!: string
}

app.post('/upload', upload.single('avatar'), bindingCargo(UploadRequest), (req, res) => {
    const { avatar, title } = getCargo<UploadRequest>(req)
    res.json({ title, size: avatar.size })
})
```

## Common mistakes

| ❌ Do not write | ✅ Write instead |
|---|---|
| `@IsString()`, `@IsNumber()`, `@IsBoolean()`, `@IsDate()` | Nothing. The declared TS type (`string`, `number`, ...) is cast and checked automatically |
| `@IsOptional()` | `@Optional()` |
| `@IsNotEmpty()`, `@IsDefined()` | Nothing (fields are required by default); add `@MinLength(1)` to reject `''` |
| `@IsEmail()`, `@IsUUID()`, `@Matches(re)`, `@IsIn([...])`, `@IsEnum(E)` | `@Email()`, `@Uuid()`, `@Regexp(re)`, `@OneOf([...])`, `@Enum(E)` |
| `@IsInt()`, `@IsPositive()` | `@Validate(v => Number.isInteger(v))`, `@Min(1)` (or `@Min(0)`) |
| `@ArrayMinSize(n)`, `@ArrayMaxSize(n)`, `@ArrayContains(...)` | `@ListMinSize(n)`, `@ListMaxSize(n)`, `@ListContains(...)` |
| `@ValidateNested()` + class-transformer `@Type` | `@Type(() => Class)` from express-cargo; nested validators run automatically |
| `{ each: true }` option on a validator | `@Each(Validator())` |
| `plainToInstance(...)`, `validate(...)`, `validateOrReject(...)` | `bindingCargo(Class)` middleware + `getCargo<Class>(req)` |
| `req.body.name` in the handler | `getCargo<Class>(req).name` |
| A field with only validators and no source | Add `@Body()` / `@Query()` / ... (otherwise `CargoSchemaError`) |
| `interface Address {...}` as a nested field type | `class Address {...}` + `@Type(() => Address)` |
| `@Type(() => String)` / `@Type` on a primitive field | Nothing for primitives; `@List(String)` for primitive arrays |
| `@Type(() => Item)` and `@List(Item)` on the same field | Only one of them |
| `@Optional()` together with `@Default(x)` | Only one of them |
| `@Header('X-Api-Key')` | `@Header('x-api-key')` |
| `@With('b')` on a field declared above `b` | Declare `b` first, then the field with `@With('b')` |
| Building error responses from `e.message` alone for nested fields | Include `e.field`, which holds the full path (`address.city`) |
| A `boolean` query flag expecting `'1'`/`'yes'` to be `true` | Send `'true'`, or declare `string` and use `@Transform` |
| A `boolean` field expecting `'maybe'` to be rejected | It becomes `false`; use the [Strict boolean](#strict-boolean) recipe |
| A discriminator without a guard on unknown values | `@OneOf([...names])` on the discriminator property of the base class |
| `@Exclude()` / `@Expose()` to hide a field from the response | Destructure it out in the handler |
| `try { ... } catch` around `getCargo` for validation errors | Handle `CargoValidationError` with `setCargoErrorHandler` or an Express error middleware |
| Forgetting `import 'reflect-metadata'` | Import it first in the entry file |
