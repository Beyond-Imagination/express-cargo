<div align="center">

# express-cargo

**Express를 위한 클래스 기반 요청 바인딩·검증 라이브러리**<br>
클래스 하나만 선언하면, 핸들러는 타입 변환과 검증을 마친 객체를 받습니다.

[![npm version](https://img.shields.io/npm/v/express-cargo.svg)](https://www.npmjs.com/package/express-cargo)
[![CI](https://github.com/Beyond-Imagination/express-cargo/actions/workflows/test.yaml/badge.svg)](https://github.com/Beyond-Imagination/express-cargo/actions/workflows/test.yaml)
[![node](https://img.shields.io/badge/node-%3E%3D20-brightgreen.svg)](packages/express-cargo/package.json)
[![license](https://img.shields.io/npm/l/express-cargo.svg)](LICENSE)

[문서](https://beyond-imagination.github.io/express-cargo/ko/) · [예제](apps/example) · [벤치마크](#벤치마크) · [English](README.md)

</div>

> **AI 코딩 도구에게:** express-cargo로 코드를 작성하기 전에 반드시 [`AI_GUIDE.md`](https://github.com/Beyond-Imagination/express-cargo/blob/develop/packages/express-cargo/AI_GUIDE.md)를 읽으세요. 프로젝트에 설치되어 있다면 `node_modules/express-cargo/AI_GUIDE.md`에 있습니다. 이 가이드에 없는 데코레이터나 함수는 쓰지 말고, class-validator의 데코레이터를 쓰지 마세요.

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
    const order = getCargo<CreateOrderRequest>(req) // CreateOrderRequest 인스턴스
    res.status(201).json(order)
})
```

클래스 하나가 `params`, `query`, `headers`, `body`에서 값을 읽어 선언한 타입으로 변환하고 검증합니다.
잘못된 요청은 핸들러까지 오지 않습니다. 실패한 필드는 모두 하나의 에러로 모이고, 빠른 시작에 있는 것과 같은
[에러 핸들러](#에러-처리)를 등록해 두면 다음과 같이 응답합니다.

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

## 특징

- **모든 입력을 클래스 하나로.** 본문, 쿼리, 라우트 파라미터, 헤더, 세션, 업로드 파일을 DTO 하나에 나란히 선언합니다.
- **타입대로 자동 변환.** `number`, `boolean`, `Date`, [Temporal](#temporal-nodejs-26), enum, 중첩 클래스, 리스트까지
  선언한 타입으로 변환하므로, URL의 `"42"`는 `42`로 들어옵니다.
- **스키마 실수는 시작할 때 드러납니다.** 잘못된 데코레이터 조합은 첫 요청이 아니라 라우트를 등록하는 순간
  `CargoSchemaError`로 알려 줍니다.
- **거절할 때도 빠릅니다.** 파싱과 검증이 zod보다 1.2~1.4배, class-validator보다 10~12배 빠릅니다. 검증 실패를 `throw` 없이
  넘기기 때문에, 잘못된 요청을 거절하는 비용이 정상 요청을 처리하는 비용과 비슷합니다.
- **그냥 Express 미들웨어.** `bindingCargo()`는 일반 `RequestHandler`를 반환하므로 지금 쓰는 미들웨어와 그대로 함께 씁니다.

## 설치

```bash
npm install express-cargo reflect-metadata
```

express-cargo는 TypeScript 데코레이터와, 데코레이터가 남기는 타입 메타데이터를 사용합니다. `tsconfig.json`에서 둘 다 켜 주세요.

```json
{
    "compilerOptions": {
        "experimentalDecorators": true,
        "emitDecoratorMetadata": true,
        "esModuleInterop": true
    }
}
```

`esModuleInterop`은 이 문서의 예제처럼 `import express from 'express'`로 불러올 때만 필요합니다.
Node.js 20 이상이 필요하며, Temporal 필드는 Node.js 26 이상에서 쓸 수 있습니다.

AI 코딩 도구를 쓴다면 패키지에 포함된 `node_modules/express-cargo/AI_GUIDE.md`나 [llms-full.txt](https://beyond-imagination.github.io/express-cargo/llms-full.txt)를 참고하도록 알려 주세요. 정확한 API 목록과 함께, class-validator에 익숙한 AI가 자주 하는 실수를 담았습니다.

## 빠른 시작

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

## 동작 방식

### 시작 시점: 스키마 규칙

`bindingCargo(Class)`는 라우트를 등록할 때 클래스와, 그 클래스가 선언한 중첩 클래스를 한 번 분석합니다.
아래 규칙을 어기는 클래스가 있으면 그 자리에서 `CargoSchemaError`를 던집니다.

- 모든 필드는 소스 데코레이터(`@Body`, `@Query`, …), `@Request`, `@Virtual` 중 정확히 하나를 가져야 합니다.
- 한 필드에는 타입 헬퍼(`@Type`, `@List`, `@Enum`)와 누락 값 데코레이터(`@Optional`, `@Default`)를 각각 하나까지만 쓸 수 있습니다.
- `@Enum`은 `@Transform`과 함께 쓸 수 없고 `@Each`로 감쌀 수도 없습니다. 업로드 파일 필드에는 `@Transform`을 쓸 수 없습니다.

예외는 `@Type`에 resolver 함수 `(data) => Class`를 넘긴 경우입니다. 이때 반환되는 클래스는 요청이 와야 알 수 있으므로,
처음 바인딩될 때 검사합니다.

### 요청마다: 세 단계

```
1. @Request 필드   fn(req)
2. 소스 필드       소스에서 읽기 ─▶ 선언 타입으로 변환 ─▶ @Transform
3. @Virtual 필드   fn(지금까지 바인딩된 객체)
```

1. **`@Request(fn)`** 필드가 가장 먼저 실행됩니다. `fn`은 Express `Request` 원본을 받으며, 결과는 타입 변환하지 않습니다.
2. **소스 필드**는 각자의 소스에서 값을 읽어 선언한 타입으로 변환한 뒤 `@Transform`을 거칩니다.
3. **`@Virtual(fn)`** 필드가 마지막에 실행됩니다. `fn`은 1·2단계의 필드가 모두 채워진 객체를 받습니다.

세 단계 모두, 얻은 값은 이어서 누락 값 처리와 검증을 거칩니다. 값이 없을 때(`undefined` 또는 `null`)는 `@Default(value)`가
있으면 그 값을, `@Optional()`이면 `null`을 넣고, 둘 다 없으면 `"<field> is required"` 에러가 됩니다. 어느 경우든 그 필드의
검증은 건너뜁니다.

모든 필드가 통과하면 인스턴스가 요청에 저장되고, `getCargo()`로 꺼낼 수 있습니다. 하나라도 실패하면 모든 필드 에러를 담은
`CargoValidationError` 하나가 [에러 핸들러](#에러-처리)로 넘어갑니다.

## 데코레이터

전체 시그니처와 예제는 [데코레이터 레퍼런스](https://beyond-imagination.github.io/express-cargo/ko/decorators/overview)에 있습니다.

### 소스

| 데코레이터               | 읽는 위치                                                    |
|--------------------------|--------------------------------------------------------------|
| `@Body(key?)`            | `req.body`                                                   |
| `@Query(key?)`           | `req.query`                                                  |
| `@Params(key?)`, `@Uri`  | `req.params`                                                 |
| `@Header(key?)`          | `req.headers`                                                |
| `@Session(key?)`         | `req.session`                                                |
| `@UploadedFile(key?)`    | 업로드 파일 하나 (multer 같은 multipart 파서 필요)            |
| `@UploadedFiles(key?)`   | 같은 필드 이름으로 올라온 파일 전체                           |

`key`를 생략하면 프로퍼티 이름을 씁니다. multer 설정은 [파일 업로드](https://beyond-imagination.github.io/express-cargo/ko/decorators/file-upload)를 참고하세요.

### 검증

`@Each`를 제외한 모든 검증 데코레이터는 마지막 인자로 커스텀 `message`를 받습니다.

| 분류         | 데코레이터                                                                                                                                       |
|--------------|--------------------------------------------------------------------------------------------------------------------------------------------------|
| 숫자         | `@Min`, `@Max`, `@Range`                                                                                                                         |
| 문자열       | `@Length`, `@MinLength`, `@MaxLength`, `@Contains`, `@Prefix`, `@Suffix`, `@Regexp`, `@Alpha`, `@Alphanumeric`, `@IsUppercase`, `@IsLowercase`  |
| 형식         | `@Email`, `@Uuid`, `@IsUrl`, `@IsJwt`, `@IsPhoneNumber`, `@IsTimeZone`, `@IsHexColor`, `@IsHexadecimal`, `@IsHash`                             |
| 비교         | `@Equal`, `@NotEqual`, `@OneOf`, `@IsTrue`, `@IsFalse`                                                                                           |
| 날짜         | `@MinDate`, `@MaxDate`, `@MinDuration`, `@MaxDuration`                                                                                           |
| 배열         | `@ListMinSize`, `@ListMaxSize`, `@ListContains`, `@ListNotContains`, `@Each(...validators)`                                                      |
| 필드 간      | `@With(field)` (다른 필드도 있어야 함), `@Without(field)` (다른 필드가 없어야 함)                                                                |
| 커스텀       | `@Validate(fn, message?)`                                                                                                                        |

### 타입, 가공, 누락 값

| 데코레이터                  | 용도                                                                                          |
|-----------------------------|-----------------------------------------------------------------------------------------------|
| `@Type(() => Class, opts?)` | 중첩 객체를 바인딩합니다. 순환 참조, resolver 함수, [다형성](https://beyond-imagination.github.io/express-cargo/ko/advanced/type-and-polymorphism)을 위한 `discriminator`를 지원합니다. |
| `@List(elementType)`        | 배열의 원소 타입을 지정합니다. 클래스, 또는 `'number'`, `'plainDate'` 같은 이름을 받습니다.    |
| `@Enum(enumObj)`            | 값을 enum 멤버로 매핑하고, 멤버가 아니면 거절합니다.                                          |
| `@Transform(fn)`            | 변환된 값을 검증 전에 가공합니다.                                                             |
| `@Request(fn)`              | Express `Request` 원본에서 값을 꺼냅니다. 예: Passport가 넣은 `req.user`                       |
| `@Virtual(fn)`              | 바인딩된 다른 필드로 값을 계산합니다.                                                         |
| `@Optional()`               | 값이 없어도 허용하며, 이때 값은 `null`이 됩니다.                                              |
| `@Default(value)`           | 값이 없으면 `value`를 씁니다.                                                                 |

어떤 데코레이터를 한 필드에 함께 쓸 수 있는지는 [스키마 규칙](#시작-시점-스키마-규칙)을 참고하세요. DTO는 다른 DTO를 상속해
필드를 물려받을 수도 있습니다. 자세한 내용은 [상속 바인딩](https://beyond-imagination.github.io/express-cargo/ko/advanced/inherited-binding)에 있습니다.

## 에러 처리

검증에 실패하면 `bindingCargo`는 라우트 핸들러를 호출하지 않고 `CargoValidationError`를 넘깁니다. 이 에러의 `errors`에는
실패한 필드마다 `field`와 `message`를 가진 `CargoFieldError`가 담깁니다. 중첩 필드는 `items[0].quantity`처럼 경로로 표시됩니다.

앱을 시작할 때 핸들러를 한 번 등록하세요.

```ts
import { setCargoErrorHandler } from 'express-cargo'

setCargoErrorHandler((err, req, res, next) => {
    res.status(400).json({
        errors: err.errors.map(e => ({ field: e.field, message: e.message })),
    })
})
```

핸들러를 등록하지 않으면 에러는 `next(err)`로 넘어가고, 에러 미들웨어에서 처리하지 않으면 Express가 500으로 응답합니다.
에러 미들웨어에서 처리하려면 다음과 같이 씁니다.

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

Node.js 26 이상에서는 필드를 내장 [`Temporal`](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Temporal) 타입으로 선언할 수 있습니다:
`Instant`, `ZonedDateTime`, `PlainDateTime`, `PlainDate`, `PlainTime`, `PlainYearMonth`, `PlainMonthDay`, `Duration`.
문자열은 `Temporal.X.from()`으로 파싱합니다. `Instant`를 제외한 타입은 JSON 본문에서
`{ "year": 2026, "month": 3, "day": 1 }` 같은 객체로도 받을 수 있습니다.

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

Node.js 20~24에서도 `Date`는 그대로 동작하지만, Temporal 필드를 선언한 클래스는 시작 시점에 `CargoSchemaError`를 던집니다.
Temporal 폴리필은 지원하지 않습니다. TypeScript는 6.0부터 Temporal 타입을 제공합니다(`"lib": ["ESNext"]`).
입력 형식과 주의할 점은 [Temporal 가이드](https://beyond-imagination.github.io/express-cargo/ko/advanced/temporal)를 참고하세요.

## 벤치마크

express-cargo, zod, class-validator + class-transformer가 같은 주문 요청을 파싱합니다. 요청에는 라우트 파라미터, 쿼리
파라미터, 헤더, 그리고 JSON 본문이 있습니다. 본문에는 앞뒤 공백을 제거하는 이름, 이메일 패턴, 나이 범위, enum 역할,
각자 규칙이 있는 중첩 항목 리스트가 들어 있습니다. 측정 전에 경계값, 누락 필드, 잘못된 입력을 포함한 공통 케이스 44건에서
세 라이브러리가 똑같은 응답을 내는지 먼저 확인합니다.

### 파싱과 검증

HTTP 없이 각 라이브러리의 파싱 미들웨어를 직접 호출합니다. 라이브러리 자체가 요청에 더하는 비용입니다.

| 시나리오           | express-cargo           | zod                     | class-validator + class-transformer |
|--------------------|------------------------:|------------------------:|------------------------------------:|
| 정상 요청          | **576,149** ops/s · 1.74 µs | 468,508 ops/s · 2.13 µs (1.2배 느림) | 57,934 ops/s · 17.26 µs (9.9배 느림) |
| 검증 실패          | **530,312** ops/s · 1.89 µs | 132,697 ops/s · 7.54 µs (4.0배 느림) | 39,771 ops/s · 25.14 µs (13.3배 느림) |
| 중첩 항목 25개     | **104,423** ops/s · 9.58 µs | 73,643 ops/s · 13.58 µs (1.4배 느림) | 9,075 ops/s · 110.19 µs (11.5배 느림) |

### HTTP 요청 전체

같은 요청을 loopback으로 Express 서버에 보냅니다. 요청당 시간 대부분이 HTTP 클라이언트, JSON 파싱, Express 자체에 쓰이므로
차이가 줄어듭니다. express-cargo는 zod와 비슷한 수준이고, class-validator보다는 1.2~1.9배 앞섭니다.

| 시나리오           | express-cargo       | zod                 | class-validator + class-transformer |
|--------------------|--------------------:|--------------------:|------------------------------------:|
| 정상 요청          | **4,411** req/s     | 4,410 req/s         | 3,681 req/s                         |
| 검증 실패          | **4,558** req/s     | 4,137 req/s         | 3,569 req/s                         |
| 중첩 항목 25개     | **4,092** req/s     | 3,877 req/s         | 2,149 req/s                         |

### 측정 방법

- **1,000회 측정**, 매번 새 Node.js 프로세스로 실행합니다. 표는 실행 간 중앙값이며, 처음 445회와 전체 1,000회의 라이브러리 간 배율은 5% 안에서 일치합니다.
- **파싱과 검증:** 실행마다 모든 케이스를 워밍업한 뒤, 케이스를 번갈아 가며 1만 호출짜리 샘플을 3개씩 측정합니다.
- **HTTP:** 실행마다 워밍업 후 라이브러리·시나리오별로 동시 요청 1,000개로 5,000건을 보냅니다. 라이브러리 측정 순서는
  실행마다 6가지 순열을 돌아가며 바꾸고, 모든 라이브러리의 라우팅 비용은 같습니다.
- **환경:** Linux의 Node.js 22.23.5, 4 vCPU Intel Xeon @ 2.10GHz (클라우드 VM). zod 4.5.4, class-validator 0.15.1, class-transformer 0.5.1, Express 4.21.2.

결과는 기기마다 다릅니다. 아래 명령은 위 설정으로 한 번 측정합니다. 표는 이 측정을 매번 새 프로세스로 1,000회 반복하면서
`--order`를 세 라이브러리의 6가지 순서로 돌아가며 바꾼 결과의 중앙값입니다.

```bash
cd apps/benchmarks
pnpm benchmark:inline 10000 3
pnpm benchmark:http 5000 1000 1 --order=express-cargo,zod,class-validator
```

인자 없이 실행하면 기본값(inline: 2만 호출 샘플 7개, HTTP: 3라운드에 걸쳐 1,000건)으로 측정하며, 빠르게 확인할 때 쓰기 좋습니다.

시나리오와 옵션은 [apps/benchmarks](apps/benchmarks/README.md)를 참고하세요.

## 저장소 구조

| 경로                      | 내용                                              |
|---------------------------|---------------------------------------------------|
| `packages/express-cargo`  | 라이브러리 본체: `src/`와 테스트                  |
| `apps/docs`               | 문서 사이트 (Docusaurus)                          |
| `apps/example`            | Express 예제 앱                                   |
| `apps/example-cjs`        | `require()`로 express-cargo를 불러오는 예제 앱    |
| `apps/benchmarks`         | zod, class-validator와의 벤치마크                 |

## 기여하기

이슈와 PR 모두 환영합니다. 개발 환경 설정, 빌드, 테스트 방법은 [DEVELOPMENT.md](DEVELOPMENT.md)를 참고하세요.

## 라이선스

[MIT](LICENSE)
