<div align="center">

# express-cargo

**Class-based request binding and validation for Express.**<br>
Declare one class, and your handler receives a typed, cast and validated object.

[![npm version](https://img.shields.io/npm/v/express-cargo.svg)](https://www.npmjs.com/package/express-cargo)
[![CI](https://github.com/Beyond-Imagination/express-cargo/actions/workflows/test.yaml/badge.svg)](https://github.com/Beyond-Imagination/express-cargo/actions/workflows/test.yaml)
[![node](https://img.shields.io/badge/node-%3E%3D20-brightgreen.svg)](packages/express-cargo/package.json)
[![license](https://img.shields.io/npm/l/express-cargo.svg)](LICENSE)

[Documentation](https://beyond-imagination.github.io/express-cargo/) · [Examples](apps/example) · [Benchmarks](#benchmarks) · [한국어](README.ko.md)

</div>

> **For AI coding assistants:** before writing code with express-cargo, read [`AI_GUIDE.md`](https://github.com/Beyond-Imagination/express-cargo/blob/develop/packages/express-cargo/AI_GUIDE.md) (`node_modules/express-cargo/AI_GUIDE.md` once installed). Use only the decorators and functions it lists, and do not use class-validator decorators.

---

```ts
import 'reflect-metadata'
import express from 'express'
import {
    Body, Query, Params, Header, Transform, Default, Optional, Enum, List,
    Min, MinLength, Email, ListMinSize, bindingCargo, getCargo,
} from 'express-cargo'

const app = express()
app.use(express.json())

enum Role { Admin = 'admin', Member = 'member' }

class OrderItem {
    @Body() sku!: string
    @Body() @Min(1) quantity!: number
}

class CreateOrderRequest {
    @Params() storeId!: number                       // "42"  → 42
    @Query() @Default(false) dryRun!: boolean        // "true" → true
    @Header('x-request-id') @Optional() requestId?: string

    @Body() @Transform((v: string) => v.trim()) @MinLength(1) name!: string
    @Body() @Email() email!: string
    @Body() @Enum(Role) role!: Role
    @Body() @List(OrderItem) @ListMinSize(1) items!: OrderItem[]
}

app.post('/stores/:storeId/orders', bindingCargo(CreateOrderRequest), (req, res) => {
    const order = getCargo<CreateOrderRequest>(req) // an instance of CreateOrderRequest
    res.status(201).json(order)
})
```

A single class reads `params`, `query`, `headers` and `body`, casts each value to its declared type and validates it.
A bad request never reaches your handler. Every failing field is collected into one error, and an
[error handler](#error-handling) like the one in Quick Start answers with:

```json
{
  "errors": [
    { "field": "storeId",           "message": "storeId must be a valid number" },
    { "field": "name",              "message": "name must be at least 1 characters" },
    { "field": "email",             "message": "email should be a valid email" },
    { "field": "role",              "message": "role must be one of: admin, member" },
    { "field": "items[0].quantity", "message": "quantity must be >= 1" }
  ]
}
```

## Highlights

- **One class for every source.** Body, query, route params, headers, session and uploaded files sit side by side in one DTO.
- **Types drive casting.** Values are cast to the declared type, including `number`, `boolean`, `Date`, [Temporal](#temporal-nodejs-26),
  enums, nested classes and lists, so `"42"` from a URL arrives as `42`.
- **Schema mistakes surface at startup.** Invalid decorator combinations throw a `CargoSchemaError` when the route is
  registered, not when the first request arrives.
- **Fast, even when rejecting.** Parsing and validation run 1.2–1.4× faster than zod and 10–12× faster than
  class-validator. Failures are passed on without `throw`, so rejecting a bad request costs about as much as accepting a good one.
- **Just Express middleware.** `bindingCargo()` returns a regular `RequestHandler` and works alongside the middleware you already use.

## Installation

```bash
npm install express-cargo reflect-metadata
```

express-cargo relies on TypeScript decorators and the type metadata they emit. Enable both in `tsconfig.json`:

```json
{
    "compilerOptions": {
        "experimentalDecorators": true,
        "emitDecoratorMetadata": true,
        "esModuleInterop": true
    }
}
```

`esModuleInterop` is needed only for the `import express from 'express'` style used in these examples.
express-cargo requires Node.js 20 or later, and Temporal fields need Node.js 26 or later.

Using an AI coding assistant? Point it at `node_modules/express-cargo/AI_GUIDE.md` (shipped with the package) or [llms-full.txt](https://beyond-imagination.github.io/express-cargo/llms-full.txt). It lists the exact API and the class-validator habits to avoid.

## Quick Start

```ts
import 'reflect-metadata'
import express from 'express'
import { Body, Params, Min, MinLength, bindingCargo, getCargo, setCargoErrorHandler } from 'express-cargo'

class UpdateUserRequest {
    @Params()
    id!: number

    @Body()
    @MinLength(2)
    name!: string

    @Body()
    @Min(0)
    age!: number
}

setCargoErrorHandler((err, req, res) => {
    res.status(400).json({ errors: err.errors.map(e => ({ field: e.field, message: e.message })) })
})

const app = express()
app.use(express.json())

app.put('/users/:id', bindingCargo(UpdateUserRequest), (req, res) => {
    const user = getCargo<UpdateUserRequest>(req)
    res.json(user)
})

app.listen(3000)
```

## How It Works

### At startup: schema rules

`bindingCargo(Class)` analyzes the class and every nested class it declares once, when the route is registered.
If any of them breaks one of these rules, it throws a `CargoSchemaError` on the spot:

- Every field has exactly one kind: a source decorator (`@Body`, `@Query`, …), `@Request` or `@Virtual`.
- A field takes at most one type helper (`@Type`, `@List` or `@Enum`) and at most one missing-value decorator
  (`@Optional` or `@Default`).
- `@Enum` cannot be combined with `@Transform` or wrapped by `@Each`, and `@Transform` cannot be applied to an uploaded file.

The one exception is a class returned by a `@Type` resolver function, `(data) => Class`. It is only known at request
time, so it is checked the first time it is bound.

### On each request: three passes

```
1. @Request fields   fn(req)
2. source fields     read from source ─▶ cast to declared type ─▶ @Transform
3. @Virtual fields   fn(object bound so far)
```

1. **`@Request(fn)`** fields run first. `fn` receives the raw Express `Request`, and its result is not cast.
2. **Source fields** are read from their source, cast to the declared type and passed through `@Transform`.
3. **`@Virtual(fn)`** fields run last. `fn` receives the object with every field from passes 1 and 2 already set.

In all three passes, the resulting value then goes through missing-value handling and validation. A missing value
(`undefined` or `null`) takes `@Default(value)` if one is set, becomes `null` under `@Optional()`, and otherwise fails
with `"<field> is required"`. Either way, that field's validators are skipped.

If every field passes, the instance is stored on the request, where `getCargo()` reads it. Otherwise a single
`CargoValidationError` holding every field error goes to your [error handler](#error-handling).

## Decorators

Full signatures and examples are in the [decorator reference](https://beyond-imagination.github.io/express-cargo/decorators/overview).

### Sources

| Decorator                | Reads from                                                   |
|--------------------------|--------------------------------------------------------------|
| `@Body(key?)`            | `req.body`                                                   |
| `@Query(key?)`           | `req.query`                                                  |
| `@Params(key?)`, `@Uri`  | `req.params`                                                 |
| `@Header(key?)`          | `req.headers`                                                |
| `@Session(key?)`         | `req.session`                                                |
| `@UploadedFile(key?)`    | a single uploaded file (needs a multipart parser such as multer) |
| `@UploadedFiles(key?)`   | all uploaded files sharing a field name                      |

`key` defaults to the property name. For multer setup, see [file uploads](https://beyond-imagination.github.io/express-cargo/decorators/file-upload).

### Validators

Every validator except `@Each` accepts an optional custom `message` as its last argument.

| Kind         | Decorators                                                                                                                                                                                 |
|--------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Number       | `@Min`, `@Max`, `@Range`                                                                                                                                                                   |
| String       | `@Length`, `@MinLength`, `@MaxLength`, `@Contains`, `@Prefix`, `@Suffix`, `@Regexp`, `@Alpha`, `@Alphanumeric`, `@IsUppercase`, `@IsLowercase`                                            |
| Format       | `@Email`, `@Uuid`, `@IsUrl`, `@IsJwt`, `@IsPhoneNumber`, `@IsTimeZone`, `@IsHexColor`, `@IsHexadecimal`, `@IsHash`                                                                       |
| Comparison   | `@Equal`, `@NotEqual`, `@OneOf`, `@IsTrue`, `@IsFalse`                                                                                                                                     |
| Date         | `@MinDate`, `@MaxDate`, `@MinDuration`, `@MaxDuration`                                                                                                                                     |
| Array        | `@ListMinSize`, `@ListMaxSize`, `@ListContains`, `@ListNotContains`, `@Each(...validators)`                                                                                                |
| Cross-field  | `@With(field)` (requires another field), `@Without(field)` (forbids another field)                                                                                                         |
| Custom       | `@Validate(fn, message?)`                                                                                                                                                                  |

### Types, transforms and missing values

| Decorator                  | Purpose                                                                                                     |
|----------------------------|-------------------------------------------------------------------------------------------------------------|
| `@Type(() => Class, opts?)` | Bind a nested object. Supports circular references, resolver functions and a `discriminator` for [polymorphism](https://beyond-imagination.github.io/express-cargo/advanced/type-and-polymorphism). |
| `@List(elementType)`       | Set the element type of an array: a class, or a name such as `'number'` or `'plainDate'`.                   |
| `@Enum(enumObj)`           | Map the value onto a member of the enum and reject anything else.                                           |
| `@Transform(fn)`           | Reshape the cast value before validation.                                                                   |
| `@Request(fn)`             | Take a value from the raw `Request`, such as `req.user` set by Passport.                                    |
| `@Virtual(fn)`             | Compute a value from the other bound fields.                                                                |
| `@Optional()`              | Allow the value to be missing, in which case it becomes `null`.                                             |
| `@Default(value)`          | Use `value` when the value is missing.                                                                      |

Which of these can share a field is covered under [schema rules](#at-startup-schema-rules). A DTO can also extend
another DTO and inherit its fields; see [inherited binding](https://beyond-imagination.github.io/express-cargo/advanced/inherited-binding).

## Error Handling

When validation fails, `bindingCargo` does not call your route handler and passes on a `CargoValidationError` instead.
Its `errors` property lists every `CargoFieldError`, each with a `field` and a `message`. Nested fields are reported
by path, such as `items[0].quantity`.

Register a handler once, at startup:

```ts
import { setCargoErrorHandler } from 'express-cargo'

setCargoErrorHandler((err, req, res, next) => {
    res.status(400).json({
        errors: err.errors.map(e => ({ field: e.field, message: e.message })),
    })
})
```

Without a registered handler, the error goes to `next(err)`, and Express answers with a 500 unless your error
middleware catches it. To handle it there instead:

```ts
import { CargoValidationError } from 'express-cargo'
import { Request, Response, NextFunction } from 'express'

app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof CargoValidationError) {
        return res.status(400).json({ errors: err.errors.map(e => ({ field: e.field, message: e.message })) })
    }
    next(err)
})
```

## Temporal (Node.js 26+)

On Node.js 26 or later, fields can be declared as built-in
[`Temporal`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal) types:
`Instant`, `ZonedDateTime`, `PlainDateTime`, `PlainDate`, `PlainTime`, `PlainYearMonth`, `PlainMonthDay` and `Duration`.
Strings are parsed with `Temporal.X.from()`. Every type except `Instant` also accepts an object in a JSON body,
such as `{ "year": 2026, "month": 3, "day": 1 }`.

```ts
class BookingRequest {
    @Body()
    @MinDate(() => Temporal.Now.plainDateISO())
    checkIn!: Temporal.PlainDate

    @Body()
    @MinDuration('PT30M')
    @MaxDuration('PT4H')
    length!: Temporal.Duration

    @Body()
    @List('plainDate')
    holidays!: Temporal.PlainDate[]
}
```

On Node.js 20–24, `Date` works as usual, but a class that declares a Temporal field throws a `CargoSchemaError` at
startup. Temporal polyfills are not supported. TypeScript ships Temporal types from version 6.0 (`"lib": ["ESNext"]`).
For input formats and caveats, see the [Temporal guide](https://beyond-imagination.github.io/express-cargo/advanced/temporal).

## Benchmarks

express-cargo, zod and class-validator + class-transformer parse the same order request: a route parameter, a query
parameter, a header, and a JSON body with a trimmed name, an email pattern, an age range, an enum role and a list of
nested items, each with its own rules. Before measuring, the benchmark checks that all three return identical responses
for 44 shared cases, including boundaries, missing fields and malformed input.

### Parsing and validation

Each library's parsing middleware is called directly, without HTTP. This is the cost the library itself adds to a request.

| Scenario                  | express-cargo           | zod                     | class-validator + class-transformer |
|---------------------------|------------------------:|------------------------:|------------------------------------:|
| Valid request             | **576,149** ops/s · 1.74 µs | 468,508 ops/s · 2.13 µs (1.2× slower) | 57,934 ops/s · 17.26 µs (9.9× slower) |
| Validation failure        | **530,312** ops/s · 1.89 µs | 132,697 ops/s · 7.54 µs (4.0× slower) | 39,771 ops/s · 25.14 µs (13.3× slower) |
| 25 nested items           | **104,423** ops/s · 9.58 µs | 73,643 ops/s · 13.58 µs (1.4× slower) | 9,075 ops/s · 110.19 µs (11.5× slower) |

### Full HTTP request

The same requests sent to an Express server over loopback. Most of each request is spent in the HTTP client, JSON parsing
and Express itself, so the gap narrows: express-cargo is on par with zod and stays 1.2–1.9× ahead of class-validator.

| Scenario                  | express-cargo       | zod                 | class-validator + class-transformer |
|---------------------------|--------------------:|--------------------:|------------------------------------:|
| Valid request             | **4,411** req/s     | 4,410 req/s         | 3,681 req/s                         |
| Validation failure        | **4,558** req/s     | 4,137 req/s         | 3,569 req/s                         |
| 25 nested items           | **4,092** req/s     | 3,877 req/s         | 2,149 req/s                         |

### Method

* **1,000 runs**, each in a fresh Node.js process. The tables show the median across runs; the ratios between libraries in the first 445 runs and in all 1,000 agree within 5%.
* **Parsing and validation:** per run, every case is warmed up, then 3 samples of 10,000 calls are taken, interleaving the cases.
* **HTTP:** per run, 5,000 requests per library and scenario at 1,000 concurrent requests after a warm-up. The library order
  rotates through all six permutations from run to run, and every library pays the same routing cost.
* **Environment:** Node.js 22.23.5 on Linux, 4 vCPU Intel Xeon @ 2.10GHz (cloud VM). zod 4.5.4, class-validator 0.15.1, class-transformer 0.5.1, Express 4.21.2.

Numbers vary by machine. Each command below is one run with the settings above; the tables are the median of 1,000 such
runs, each in a new process, with `--order` rotated through the six orders of the three libraries.

```bash
cd apps/benchmarks
pnpm benchmark:inline 10000 3
pnpm benchmark:http 5000 1000 1 --order=express-cargo,zod,class-validator
```

Without arguments the commands use their defaults (inline: 7 samples of 20,000 calls; HTTP: 1,000 requests over 3 rounds),
which are enough for a quick check.

See [apps/benchmarks](apps/benchmarks/README.md) for the scenarios and options.

## Repository Layout

| Path                      | Contents                                         |
|---------------------------|--------------------------------------------------|
| `packages/express-cargo`  | The library: `src/` and its tests                |
| `apps/docs`               | Documentation site (Docusaurus)                  |
| `apps/example`            | Example Express app                              |
| `apps/example-cjs`        | Example app that loads express-cargo with `require()` |
| `apps/benchmarks`         | Benchmarks against zod and class-validator       |

## Contributing

Issues and pull requests are welcome. See [DEVELOPMENT.md](DEVELOPMENT.md) for setup, build and test commands.

## License

[MIT](LICENSE)
