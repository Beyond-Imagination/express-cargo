# express-cargo

**Class-based request binding and validation for Express — faster than zod, and about 10× faster than class-validator.**

Declare one class with decorators, and express-cargo reads `body`, `query`, `params`, `headers` and more,
casts each value to its declared type, transforms and validates it, and hands your handler a typed object.

| Parsing + validation, ops/sec (higher is better) | express-cargo | zod        | class-validator + class-transformer |
|--------------------------------------------------|--------------:|-----------:|------------------------------------:|
| Valid request                                    | **576,149**   | 468,508    | 57,934                              |
| Validation failure                               | **530,312**   | 132,697    | 39,771                              |
| Valid request with 25 nested items               | **104,423**   | 73,643     | 9,075                               |

<sub>Median of 1,000 runs, each in a fresh Node.js process, calling each library's middleware with the same request and rules. See [Benchmarks](#benchmarks) for the method and the full HTTP results.</sub>

---

## Installation

```bash
npm install express-cargo reflect-metadata
```

---

## TypeScript Configuration
express-cargo uses TypeScript decorators and runtime type metadata.
To use it properly, you need to install TypeScript and enable a few compiler options.

### 1. Install TypeScript (if not already installed)
```
npm install -D typescript
```

### 2. Enable Decorator Support
Add the following settings to your tsconfig.json:

```json
{
    "compilerOptions": {
        "experimentalDecorators": true,
        "emitDecoratorMetadata": true
    }
}
```

---

## Quick Start

```ts
import express from 'express'
import { Body, bindingCargo, getCargo, Min, Header, Params } from 'express-cargo'

const app = express()
app.use(express.json())

class RequestExample {
    @Body()
    name!: string

    @Body()
    @Min(0)
    age!: number

    @Params('id')
    id!: number

    @Header()
    authorization!: string
}

app.post('/:id', bindingCargo(RequestExample), (req, res) => {
    const data = getCargo<RequestExample>(req)
    // write your code with bound data
})

app.listen(3000)
```

---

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

---

## Documentation

Full guide and API reference:  
👉 [express-cargo Documentation](https://beyond-imagination.github.io/express-cargo/)

---

## Why express-cargo?

* **Fast**: In the benchmark below, express-cargo parses and validates a request 1.2–1.4× faster than zod and 10–12× faster than class-validator + class-transformer.
* **Cheap rejections**: Validation failures go to the error handler without throwing, so rejecting a bad request costs about as much as accepting a good one — 4× less than zod and 13× less than class-validator.
* **One class for every source**: A single DTO reads from body, query, params, headers, session and uploaded files. No merging `req.body`, `req.params` and `req.query` by hand before validating.
* **Types drive casting**: Values are cast from the declared TypeScript type (`number`, `boolean`, `Date`, Temporal, enums, nested classes and lists), so `"35"` in a query string arrives as `35`.
* **Type safety**: The handler receives an instance of the class you declared, fully typed.
* **Plain Express middleware**: `bindingCargo()` is an ordinary middleware and works alongside the middleware you already use.

---

### Binding Decorators

| Decorator          | Description                                                       | Example                                          |
|--------------------|-------------------------------------------------------------------|--------------------------------------------------|
| `@Body()`          | Binds a field from `req.body`                                     | `@Body() name: string`                           |
| `@Query()`         | Binds a field from `req.query`                                    | `@Query() page: number`                          |
| `@Params()`        | Binds a field from `req.params`                                   | `@Params() id: string`                           |
| `@Uri()`           | alias of `@Params()`                                              | `@Uri() id: string`                              |
| `@Header()`        | Binds a field from `req.headers`                                  | `@Header() token: string`                        |
| `@Session()`       | Binds a field from `req.session`                                  | `@Session() userId: string`                      |
| `@UploadedFile()`  | Binds a single uploaded file from a `multipart/form-data` request | `@UploadedFile() avatar: Express.Multer.File`    |
| `@UploadedFiles()` | Binds all uploaded files sharing a field name as an array         | `@UploadedFiles() photos: Express.Multer.File[]` |

> File binding needs a multipart parser (e.g. [multer](https://github.com/expressjs/multer)) to run before `bindingCargo`. See [File Upload Decorators](https://beyond-imagination.github.io/express-cargo/decorators/file-upload) for details.

### Validation Decorators

| Decorator                                                                     | Description                                                                                                                                                      | Example                                                                                                                  |
|-------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------------|
| `@Min(minimum: number)`                                                       | Number must be greater than or equal to `minimum`.                                                                                                               | `@Min(18) age!: number`                                                                                                  |
| `@Max(maximum: number)`                                                       | Number must be less than or equal to `maximum`.                                                                                                                  | `@Max(100) score!: number`                                                                                               |
| `@Range(min: number, max: number)`                                            | Number must be between `min` and `max` (inclusive).                                                                                                              | `@Range(1, 5) rating!: number`                                                                                           |
| `@Contains(seed: string)`                                                     | String must contain `seed`.                                                                                                                                      | `@Contains('hello') greeting!: string`                                                                                   |
| `@Prefix(prefixText: string)`                                                 | String must start with `prefixText`.                                                                                                                             | `@Prefix('IMG_') fileName!: string`                                                                                      |
| `@Suffix(suffixText: string)`                                                 | String must end with `suffixText`.                                                                                                                               | `@Suffix('.jpg') fileName!: string`                                                                                      |
| `@Length(value: number)`                                                      | String length must be exactly `value`.                                                                                                                           | `@Length(6) otp!: string`                                                                                                |
| `@MinLength(min: number)`                                                     | String length must be greater than or equal to `min`.                                                                                                            | `@MinLength(8) password!: string`                                                                                        |
| `@MaxLength(max: number)`                                                     | String length must be less than or equal to `max`.                                                                                                               | `@MaxLength(20) username!: string`                                                                                       |
| `@Equal(value: any)`                                                          | Value must be strictly equal to `value`. Dates and Temporal values are compared by value.                                                                        | `@Equal('production') env!: string`                                                                                      |
| `@NotEqual(value: any)`                                                       | Value must not be equal to `value`. Dates and Temporal values are compared by value.                                                                             | `@NotEqual('admin') role!: string`                                                                                       |
| `@IsTrue()`                                                                   | Value must be `true`.                                                                                                                                            | `@IsTrue() acceptedTerms!: boolean`                                                                                      |
| `@IsFalse()`                                                                  | Value must be `false`.                                                                                                                                           | `@IsFalse() blocked!: boolean`                                                                                           |
| `@OneOf(options: readonly any[])`                                             | Value must be one of `options`. Dates and Temporal values are compared by value.                                                                                 | `@OneOf(['credit','debit'] as const) method!: 'credit' \| 'debit'`                                                       |
| `@ListContains(values: any[], comparator?: (expected, actual) => boolean)`    | The array must contain all specified values. When `comparator` is provided, all comparisons are delegated to it.                                                 | `@ListContains([1, 2]) nums!: number[]`<br>`@ListContains(['a'], (e, a) => a.toLowerCase() === e) strs!: string[]`       |
| `@ListNotContains(values: any[], comparator?: (expected, actual) => boolean)` | The array must NOT contain any of the specified values. When `comparator` is provided, all comparisons are delegated to it.                                      | `@ListNotContains([1, 2]) nums!: number[]`<br>`@ListNotContains(['a'], (e, a) => a.toLowerCase() === e) strs!: string[]` |
| `@ListMaxSize(max: number, message?)`                                         | The array must contain no more than `max` elements.                                                                                                              | `@ListMaxSize(5) tags!: string[]`                                                                                        |
| `@ListMinSize(min: number, message?)`                                         | The array must contain at least `min` elements.                                                                                                                  | `@ListMinSize(5) tags!: string[]`                                                                                        |
| `@Each(...args: (Validator \| Function)[])`                                   | Applies validation rules to every individual element within an array. Wraps validation decorators only.                                                          | `@Each(Length(10)) tags!: string[]`                                                                                      |
| `@Validate(validateFn, message?)`                                             | Custom validation function.                                                                                                                                      | `@Validate(v => typeof v === 'string' && v.includes('@'), 'invalid email') email!: string`                               |
| `@Regexp(pattern: RegExp, message?)`                                          | String must match the given regular expression.                                                                                                                  | `@Regexp(/^[0-9]+$/, 'digits only') phone!: string`                                                                      |
| `@Email()`                                                                    | String must be email format.                                                                                                                                     | `@Email() email!: string`                                                                                                |
| `@Uuid(version?, message?)`                                                   | Validates that the field is a valid UUID, optionally restricted to a specific version (v1, v3, v4, or v5).                                                       | `@Uuid('v4') requestId!: string`                                                                                         |
| `@Alpha(message?: string)`                                                    | Validates that the field contains alphabetic characters (A–Z, a–z) only.                                                                                         | `@Alpha() firstName!: string`                                                                                            |
| `@Alphanumeric(message?: string)`                                             | Validates that the field contains alphanumeric characters (A-Z, a-z, 0-9) only.                                                                                  | `@Alphanumeric() productCode!: string`                                                                                   |
| `@IsUppercase(message?: string)`                                              | Validates that the field contains only uppercase characters.                                                                                                     | `@IsUppercase() countryCode!: string`                                                                                    |
| `@IsLowercase(message?: string)`                                              | Validates that the field contains only lowercase characters.                                                                                                     | `@IsLowercase() username!: string`                                                                                       |
| `@IsJwt(message?: string)`                                                    | Validates that the field is a valid JSON Web Token (JWT) in `header.payload.signature` format using Base64URL characters.                                        | `@IsJwt() accessToken!: string`                                                                                          |
| `@IsUrl(options?: IsUrlOptions, message?: string)`                            | Validates that the field is a valid URL. `http`, `https`, and `ftp` protocols are allowed by default. Use `options.protocols` to customize allowed protocols.    | `@IsUrl() website!: string`                                                                                              |
| `@IsPhoneNumber(region?: CountryCode, message?: string)`                      | Validates that the field is a valid phone number using libphonenumber-js. Supports all countries. With a region, local formats are accepted.                     | `@IsPhoneNumber('KR') phone!: string`                                                                                    |
| `@IsTimeZone(message?: string)`                                               | Validates that the field is a valid IANA timezone identifier (e.g., `Asia/Seoul`, `UTC`). Uses the built-in `Intl` API.                                          | `@IsTimeZone() tz!: string`                                                                                              |
| `@IsHexColor(message?: string)`                                               | Validates that the field is a valid hex color code. Supports `#RGB`, `#RGBA`, `#RRGGBB`, and `#RRGGBBAA` formats (case-insensitive). The `#` prefix is required. | `@IsHexColor() color!: string`                                                                                           |
| `@IsHexadecimal(message?: string)`                                            | Validates that the field is a hexadecimal number (characters `0-9` and `a-f`, case-insensitive). The `0x` prefix is also allowed.                                | `@IsHexadecimal() color!: string`                                                                                        |
| `@IsHash(algorithm: HashAlgorithm, message?: string)`                         | Validates that the field is a valid hash string for the given algorithm. Supported: `md5`, `sha1`, `sha256`, `sha384`, `sha512`, `crc32`, `crc32b`.              | `@IsHash('sha256') checksum!: string`                                                                                    |
| `@MinDate(min, message?)`                                                     | Value must be on or after `min`. `min` is a `Date`, a [Temporal](#temporal-nodejs-26) value of the field's type, or a function returning one.                    | `@MinDate(new Date('2000-01-01')) createdAt!: Date`                                                                      |
| `@MaxDate(max, message?)`                                                     | Value must be on or before `max`. `max` is a `Date`, a [Temporal](#temporal-nodejs-26) value of the field's type, or a function returning one.                   | `@MaxDate(new Date('2099-12-31')) createdAt!: Date`                                                                      |
| `@MinDuration(min, message?)`                                                 | A `Temporal.Duration` must be at least `min`, given as a `Duration` or an ISO 8601 string. Node.js 26+.                                                          | `@MinDuration('PT5M') length!: Temporal.Duration`                                                                        |
| `@MaxDuration(max, message?)`                                                 | A `Temporal.Duration` must be at most `max`, given as a `Duration` or an ISO 8601 string. Node.js 26+.                                                           | `@MaxDuration('PT2H') length!: Temporal.Duration`                                                                        |
| `@With(fieldName: string)`                                                    | Validates that if the decorated field has a value, the specified target field (fieldName) must also have a value, establishing a mandatory dependency.           | `@With('price') discountRate?: number`                                                                                   |
| `@Without(fieldName: string)`                                                 | Validates that if the decorated field has a value, the specified target field (fieldName) must NOT have a value, establishing a mutually exclusive relationship. | `@Without('isGuest') password?: string`                                                                                  |

---

### Transform Decorators

| Decorator                  | Description                               | Example                                                                 |
|----------------------------|-------------------------------------------|-------------------------------------------------------------------------|
| `@Transform(transformer)`  | Transform the parsed value                | `@Transform(v => v.trim()) name!: string`                               |
| `@Request<T>(transformer)` | Extract value from Express Request object | `@Request<object>(req => req.user!) user!: object`                       |
| `@Virtual(transformer)`    | Compute value from other fields           | `@Virtual(obj => obj.firstName + ' ' + obj.lastName) fullName!: string` |

### Binding Order and Priority

`bindingCargo()` fills each request object in a fixed order. This matters when a field uses a transformer or when a computed field depends on other fields.

#### When the Value Exists

1. The `@Request()` decorator runs first. Its transformer receives the raw Express `Request` object and bypasses source lookup and built-in type casting.
2. Source decorators run next: `@Body()`, `@Query()`, `@Params()`, `@Uri()`, `@Header()`, and `@Session()`.
   The value is read from the selected request source, type-cast to the declared property type, passed through `@Transform()` when present, and then validated.
3. The `@Virtual()` decorator runs last. Its transformer receives the request object after request and source fields have been bound.

#### Passport.js Example

Passport sets the authenticated user on `req.user`. Run Passport authentication before `bindingCargo()`, then bind that object with `@Request<object>`.

```ts
import passport from 'passport'
import { Request, bindingCargo, getCargo } from 'express-cargo'

class PassportRequest {
    @Request<object>(req => req.user!)
    user!: object
}

app.get('/passport', passport.authenticate('bearer', { session: false }), bindingCargo(PassportRequest), (req, res) => {
    const cargo = getCargo<PassportRequest>(req)
    res.json(cargo)
})
```

`@Request` assigns `req.user` as-is without built-in type casting. Use an application-specific type instead of `object` when code needs access to fields such as `user.id`.

```ts
class OrderRequest {
    @Body()
    price!: number

    @Body()
    quantity!: number

    @Virtual((order: OrderRequest) => order.price * order.quantity)
    total!: number
}
```

In this example, `price` and `quantity` are bound before `total` is computed.

#### When the Value Is Missing

When a value is `undefined` or `null`, express-cargo handles it in this order:

1. `@Default(value)` uses the default value.
2. `@Optional()` sets the property to `null`.
3. If neither is present, a required-field error is added.

After a missing value is handled by one of these paths, the remaining transform and validation steps for that field are skipped.

### Type Helper Decorators

| Decorator                          | Description                                                                                                           | Example                           |
|------------------------------------|-----------------------------------------------------------------------------------------------------------------------|-----------------------------------|
| `@Type(typeFn, options?)`          | Specifies the class used to transform raw data. Supports dynamic class resolution and resolves circular dependencies. | `@Type(() => User) user!: User`   |
| `@List(elementType)`               | Specify array element type                                                                                            | `@List(String) tags!: string[]`   |
| `@Enum(enumObj: object, message?)` | Maps the value onto a member of `enumObj`, and rejects a value that is not a member.                                  | `@Enum(UserRole) role!: UserRole` |

> A field takes at most one type helper. `@Enum` installs its own transformer, so it cannot be combined with `@Transform`, and `@Each` cannot wrap it. See [Type Helper Decorators](https://beyond-imagination.github.io/express-cargo/decorators/type-helpers) for details.

### Missing-Value Decorators

| Decorator         | Description                                      | Example                      |
|-------------------|--------------------------------------------------|------------------------------|
| `@Optional()`     | Skip validation when value is null or undefined. | `@Optional() value?: number` |
| `@Default(value)` | Set default value when field is missing          | `@Default(0) count!: number` |

> A field takes a single missing-value strategy; `@Optional` and `@Default` cannot be combined.

### Temporal (Node.js 26+)

On Node.js 26 or later, fields can use the built-in [`Temporal`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal) types:
`Instant`, `ZonedDateTime`, `PlainDateTime`, `PlainDate`, `PlainTime`, `PlainYearMonth`, `PlainMonthDay` and `Duration`.
Strings are parsed with `Temporal.X.from()`, and a request body may also send an object such as `{ "year": 2026, "month": 3, "day": 1 }`.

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

> On Node.js 20–24, `Date` works as before; a DTO that declares a Temporal field stops the app at startup with a `CargoSchemaError`. Temporal polyfills are not supported. TypeScript ships Temporal types from 6.0 (`"lib": ["ESNext"]`). See the [Temporal guide](https://beyond-imagination.github.io/express-cargo/advanced/temporal) for input formats, validators and caveats.

### Error Handling

When validation fails, `bindingCargo` throws a `CargoValidationError` containing a list of `CargoFieldError` objects. You can handle it using `setCargoErrorHandler` (recommended) or Express's built-in error middleware.

**Option 1: `setCargoErrorHandler` (Recommended)**

Register a global handler once at app startup:

```ts
import { setCargoErrorHandler, CargoValidationError } from 'express-cargo'

setCargoErrorHandler((err, req, res, next) => {
    res.status(400).json({
        error: 'Validation failed',
        details: err.errors.map(e => ({
            field: e.field,
            message: e.message,
        })),
    })
})
```

**Option 2: Express Error Middleware**

```ts
import { CargoValidationError } from 'express-cargo'
import { Request, Response, NextFunction } from 'express'

app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof CargoValidationError) {
        return res.status(400).json({
            error: 'Validation failed',
            details: err.errors.map(e => ({
                field: e.field,
                message: e.message,
            })),
        })
    }
    next(err)
})
```

> If `setCargoErrorHandler` is registered, it takes priority over the Express error middleware. The Express error middleware will only receive the error if `next(err)` is called inside `setCargoErrorHandler`.

## License

MIT
