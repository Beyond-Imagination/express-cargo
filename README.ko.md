# express-cargo

**Express를 위한 클래스 기반 request 바인딩·검증 라이브러리 — zod보다 빠르고, class-validator보다 약 10배 빠릅니다.**

데코레이터를 붙인 클래스 하나만 선언하면 express-cargo가 `body`, `query`, `params`, `headers` 등에서 값을 읽고,
선언한 타입으로 변환하고, 가공·검증까지 마친 뒤 타입이 지정된 객체로 핸들러에 넘겨줍니다.

| 파싱 + 검증, ops/sec (높을수록 좋음) | express-cargo | zod        | class-validator + class-transformer |
|--------------------------------------|--------------:|-----------:|------------------------------------:|
| 정상 요청                            | **576,149**   | 468,508    | 57,934                              |
| 검증 실패                            | **530,312**   | 132,697    | 39,771                              |
| 중첩 항목 25개를 가진 정상 요청      | **104,423**   | 73,643     | 9,075                               |

<sub>같은 요청과 같은 규칙으로 각 라이브러리의 미들웨어를 호출해, 매번 새 Node.js 프로세스로 1,000회 측정한 중앙값입니다. 측정 방법과 HTTP 결과는 [벤치마크](#벤치마크)를 참고하세요.</sub>

---

## 설치

```bash
npm install express-cargo reflect-metadata
```

---

## TypeScript 설정
express-cargo는 TypeScript 데코레이터와 런타임 타입 메타데이터를 사용합니다.
정상적으로 동작시키기 위해서는 TypeScript를 설치하고 몇 가지 컴파일 옵션을 활성화해야 합니다.

### 1. TypeScript 설치 (아직 설치하지 않았다면)
```
npm install -D typescript
```

### 2. 데코레이터 지원 활성화
`tsconfig.json`에 다음을 추가하세요:

```json
{
    "compilerOptions": {
        "experimentalDecorators": true,
        "emitDecoratorMetadata": true
    }
}
```

---

## 빠른 시작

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

## 벤치마크

express-cargo, zod, class-validator + class-transformer가 같은 주문 요청을 파싱합니다. 요청에는 route 파라미터, query
파라미터, header, 그리고 JSON body가 있습니다. body에는 앞뒤 공백을 제거하는 이름, 이메일 패턴, 나이 범위, enum 역할,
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

---

## 문서

전체 가이드와 API 레퍼런스:  
👉 [express-cargo 문서](https://beyond-imagination.github.io/express-cargo/)

---

## 왜 express-cargo인가?

- **빠른 속도**: 아래 벤치마크에서 express-cargo는 request 파싱과 검증을 zod보다 1.2~1.4배, class-validator + class-transformer보다 10~12배 빠르게 처리합니다.
- **가벼운 검증 실패 처리**: 검증 실패를 예외로 던지지 않고 에러 핸들러로 넘기므로, 잘못된 요청을 거절하는 비용이 정상 요청을 처리하는 비용과 비슷합니다. zod보다 4배, class-validator보다 13배 적습니다.
- **모든 입력을 클래스 하나로**: DTO 하나로 body, query, params, headers, session, 업로드 파일을 모두 읽습니다. 검증 전에 `req.body`, `req.params`, `req.query`를 직접 합칠 필요가 없습니다.
- **타입에 따른 자동 변환**: 선언한 TypeScript 타입(`number`, `boolean`, `Date`, Temporal, enum, 중첩 클래스, 리스트)으로 값을 변환하므로, query string의 `"35"`가 `35`로 들어옵니다.
- **타입 안전성**: 핸들러는 선언한 클래스의 인스턴스를 타입 그대로 받습니다.
- **일반 Express 미들웨어**: `bindingCargo()`는 평범한 미들웨어라 기존에 쓰던 미들웨어와 함께 동작합니다.

---

### 요청 바인딩 데코레이터

| 데코레이터              | 설명                                        | 예시                                               |
|--------------------|-------------------------------------------|--------------------------------------------------|
| `@Body()`          | `req.body` 의 필드를 바인딩                      | `@Body() name: string`                           |
| `@Query()`         | `req.query` 의 필드를 바인딩                     | `@Query() page: number`                          |
| `@Params()`        | `req.params` 의 필드를 바인딩                    | `@Params() id: string`                           |
| `@Uri()`           | `@Params()` 의 별칭                          | `@Uri() id: string`                              |
| `@Header()`        | `req.headers` 의 필드를 바인딩                   | `@Header() token: string`                        |
| `@Session()`       | `req.session` 의 필드를 바인딩                   | `@Session() userId: string`                      |
| `@UploadedFile()`  | `multipart/form-data` 요청에서 단일 업로드 파일을 바인딩 | `@UploadedFile() avatar: Express.Multer.File`    |
| `@UploadedFiles()` | 같은 필드 이름을 가진 업로드 파일 전체를 배열로 바인딩           | `@UploadedFiles() photos: Express.Multer.File[]` |

> 파일 바인딩은 `bindingCargo` 앞에서 multipart 파서([multer](https://github.com/expressjs/multer) 등)가 먼저 실행되어야 합니다. 자세한 내용은 [파일 업로드 데코레이터](https://beyond-imagination.github.io/express-cargo/ko/decorators/file-upload) 문서를 참고하세요.
---

### 검증 데코레이터

| 데코레이터                                                                         | 설명                                                                                                          | 예시                                                                                         |
|-------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------|
| `@Min(minimum: number)`                                                       | 숫자가 `minimum` 이상이어야 함                                                                                       | `@Min(18) age!: number`                                                                    |
| `@Max(maximum: number)`                                                       | 숫자가 `maximum` 이하이어야 함                                                                                       | `@Max(100) score!: number`                                                                 |
| `@Range(min: number, max: number)`                                            | 숫자가 `min` 이상 `max` 이하 범위에 포함되어야 함                                                                           | `@Range(1, 5) rating!: number`                                                             |
| `@Contains(seed: string)`                                                     | 문자열이 `seed` 를 포함해야 함                                                                                        | `@Contains('hello') greeting!: string`                                                     |
| `@Prefix(prefixText: string)`                                                 | 문자열이 `prefixText` 로 시작해야 함                                                                                  | `@Prefix('IMG_') fileName!: string`                                                        |
| `@Suffix(suffixText: string)`                                                 | 문자열이 `suffixText` 로 끝나야 함                                                                                   | `@Suffix('.jpg') fileName!: string`                                                        |
| `@Length(value: number)`                                                      | 문자열 길이가 정확히 `value` 여야 함                                                                                    | `@Length(6) otp!: string`                                                                  |
| `@MinLength(min: number)`                                                     | 문자열 길이가 `min` 이상이어야 함                                                                                       | `@MinLength(8) password!: string`                                                          |
| `@MaxLength(max: number)`                                                     | 문자열 길이가 `max` 이하이어야 함                                                                                       | `@MaxLength(20) username!: string`                                                         |
| `@Equal(value: any)`                                                          | 값이 `value` 와 정확히 일치해야 함. 날짜와 Temporal 값은 값으로 비교                                                             | `@Equal('production') env!: string`                                                        |
| `@NotEqual(value: any)`                                                       | 값이 `value` 와 달라야 함. 날짜와 Temporal 값은 값으로 비교                                                                  | `@NotEqual('admin') role!: string`                                                         |
| `@IsTrue()`                                                                   | 값이 `true` 여야 함                                                                                              | `@IsTrue() acceptedTerms!: boolean`                                                        |
| `@IsFalse()`                                                                  | 값이 `false` 여야 함                                                                                             | `@IsFalse() blocked!: boolean`                                                             |
| `@OneOf(options: readonly any[])`                                             | 값이 `options` 중 하나여야 함. 날짜와 Temporal 값은 값으로 비교                                                               | `@OneOf(['credit','debit'] as const) method!: 'credit' \| 'debit'`                         |
| `@ListContains(values: any[], comparator?: (expected, actual) => boolean)`    | 배열이 지정된 모든 값을 포함해야 함. `comparator` 제공 시 모든 비교를 위임                                                           | `@ListContains([1, 2]) nums!: number[]`                                                    |
| `@ListNotContains(values: any[], comparator?: (expected, actual) => boolean)` | 배열이 지정된 값을 포함하지 않아야 함. `comparator` 제공 시 모든 비교를 위임                                                          | `@ListNotContains([1, 2]) nums!: number[]`                                                 |
| `@ListMaxSize(max: number, message?)`                                         | 배열의 요소 수가 `max` 이하이어야 함                                                                                     | `@ListMaxSize(5) tags!: string[]`                                                          |
| `@ListMinSize(min: number, message?)`                                         | 배열의 요소 수가 `min` 이상이어야 함                                                                                     | `@ListMinSize(5) tags!: string[]`                                                          |
| `@Each(...args: (Validator \| Function)[])`                                   | 배열 내의 모든 요소에 검증 규칙을 개별 적용. 검증 데코레이터만 감쌀 수 있음                                                                | `@Each(Length(10)) tags!: string[]`                                                        |
| `@Validate(validateFn, message?)`                                             | 커스텀 검증 함수를 사용                                                                                               | `@Validate(v => typeof v === 'string' && v.includes('@'), 'invalid email') email!: string` |
| `@Regexp(pattern: RegExp, message?)`                                          | 문자열이 주어진 정규식을 만족해야 함                                                                                        | `@Regexp(/^[0-9]+$/, 'digits only') phone!: string`                                        |
| `@Email()`                                                                    | 값이 이메일 형식이어야 함                                                                                              | `@Email() email!: string`                                                                  |
| `@Uuid(version?, message?)`                                                   | 값이 유효한 UUID 형식이어야 하며, 선택적으로 특정 버전(v1, v3, v4, v5)으로 제한할 수 있습니다.                                             | `@Uuid('v4') requestId!: string`                                                           |
| `@Alpha(message?: string)`                                                    | 문자열에 알파벳(A–Z, a–z)만 포함되어야 합니다.                                                                              | `@Alpha() firstName!: string `                                                             |
| `@Alphanumeric(message?: string)`                                             | 필드에 알파벳과 숫자(A-Z, a-z, 0-9)만 포함되어야 합니다.                                                                      | `@Alphanumeric() productCode!: string`                                                     |
| `@IsUppercase(message?: string)`                                              | 필드에 대문자만 포함되어야 합니다.                                                                                         | `@IsUppercase() countryCode!: string`                                                      |
| `@IsLowercase(message?: string)`                                              | 필드에 소문자만 포함되어야 합니다.                                                                                         | `@IsLowercase() username!: string`                                                         |
| `@IsJwt(message?: string)`                                                    | 필드가 유효한 JSON Web Token(JWT)인지 검증합니다. Base64URL 문자로 이루어진 `header.payload.signature` 형식이어야 합니다.               | `@IsJwt() accessToken!: string`                                                            |
| `@IsUrl(options?: IsUrlOptions, message?: string)`                            | 필드가 유효한 URL인지 검증합니다. 기본적으로 `http`, `https`, `ftp` 프로토콜을 허용하며, `options.protocols`로 변경할 수 있습니다.              | `@IsUrl() website!: string`                                                                |
| `@IsPhoneNumber(region?: CountryCode, message?: string)`                      | 필드가 유효한 전화번호인지 검증합니다. libphonenumber-js를 사용해 전 세계 모든 국가를 지원합니다. 지역 코드 지정 시 로컬 형식도 허용됩니다.                    | `@IsPhoneNumber('KR') phone!: string`                                                      |
| `@IsTimeZone(message?: string)`                                               | 필드가 유효한 IANA 타임존 식별자인지 검증합니다(예: `Asia/Seoul`, `UTC`). 내장 `Intl` API를 사용합니다.                                 | `@IsTimeZone() tz!: string`                                                                |
| `@IsHexColor(message?: string)`                                               | 필드가 유효한 16진수 색상 코드인지 검증합니다. `#RGB`, `#RGBA`, `#RRGGBB`, `#RRGGBBAA` 형식을 지원합니다(대소문자 구분 없음).                  | `@IsHexColor() color!: string`                                                             |
| `@IsHexadecimal(message?: string)`                                            | 필드가 16진수 숫자인지 검증합니다. `0-9` 및 `a-f` 문자(대소문자 구분 없음)만 허용되며, `0x` 접두사도 허용됩니다.                                   | `@IsHexadecimal() color!: string`                                                          |
| `@IsHash(algorithm: HashAlgorithm, message?: string)`                         | 필드가 주어진 해시 알고리즘에 대한 유효한 해시 문자열인지 검증합니다. 지원: `md5`, `sha1`, `sha256`, `sha384`, `sha512`, `crc32`, `crc32b`. | `@IsHash('sha256') checksum!: string`                                                      |
| `@MinDate(min, message?)`                                                     | 값이 `min`과 같거나 이후인지 검증합니다. `min`은 `Date`, 필드 타입과 같은 [Temporal](#temporal-nodejs-26) 값, 또는 이를 반환하는 함수입니다.     | `@MinDate(new Date('2000-01-01')) createdAt!: Date`                                        |
| `@MaxDate(max, message?)`                                                     | 값이 `max`와 같거나 이전인지 검증합니다. `max`는 `Date`, 필드 타입과 같은 [Temporal](#temporal-nodejs-26) 값, 또는 이를 반환하는 함수입니다.     | `@MaxDate(new Date('2099-12-31')) createdAt!: Date`                                        |
| `@MinDuration(min, message?)`                                                 | `Temporal.Duration`이 `min` 이상인지 검증합니다. `min`은 `Duration` 또는 ISO 8601 문자열입니다. Node.js 26 이상.                 | `@MinDuration('PT5M') length!: Temporal.Duration`                                          |
| `@MaxDuration(max, message?)`                                                 | `Temporal.Duration`이 `max` 이하인지 검증합니다. `max`는 `Duration` 또는 ISO 8601 문자열입니다. Node.js 26 이상.                 | `@MaxDuration('PT2H') length!: Temporal.Duration`                                          |
| `@With(fieldName: string)`                                                    | 데코레이터가 적용된 필드에 값이 있을 경우, 지정된 대상 필드 (fieldName)도 반드시 값을 가져야 함을 검증하여, 두 필드 간의 필수적인 의존 관계를 설정합니다.              | `@With('price') discountRate?: number`                                                     |
| `@Without(fieldName: string)`                                                 | 데코레이터가 선언된 필드에 값이 있을 경우, 지정된 타겟 필드(fieldName)는 반드시 값이 없어야 함을 검증하여 상호 배타적 관계를 설정합니다.                         | `@Without('isGuest') password?: string`                                                    |

---

### Transform 데코레이터

| 데코레이터                      | 설명                        | 예시                                                                      |
|----------------------------|---------------------------|-------------------------------------------------------------------------|
| `@Transform(transformer)` | 파싱된 값에 추가 변환 적용           | `@Transform(v => v.trim()) name!: string`                               |
| `@Request<T>(transformer)` | Express Request 객체에서 값 추출 | `@Request<object>(req => req.user!) user!: object`                       |
| `@Virtual(transformer)`   | 다른 필드들을 기반으로 값 계산         | `@Virtual(obj => obj.firstName + ' ' + obj.lastName) fullName!: string` |

### 바인딩 순서와 우선순위

`bindingCargo()`는 각 request object를 정해진 순서대로 채웁니다. 필드에 transformer가 있거나 계산 필드가 다른 필드에 의존할 때 이 순서가 중요합니다.

#### 값이 있을 때

1. `@Request()` 데코레이터가 먼저 실행됩니다. raw Express `Request` 객체를 받고, source 조회와 기본 타입 캐스팅을 건너뜁니다.
2. Source 데코레이터가 다음에 실행됩니다: `@Body()`, `@Query()`, `@Params()`, `@Uri()`, `@Header()`, `@Session()`.
   선택된 request source에서 값을 읽고, 선언된 property 타입으로 캐스팅한 뒤, `@Transform()`이 있으면 실행하고, 그 다음 검증합니다.
3. `@Virtual()` 데코레이터는 마지막에 실행됩니다. request field와 source field가 바인딩된 뒤의 request object를 받습니다.

#### Passport.js 예시

Passport는 인증된 사용자를 `req.user`에 설정합니다. Passport 인증을 `bindingCargo()`보다 먼저 실행한 다음, 해당 객체를 `@Request<object>`로 바인딩합니다.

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

`@Request`는 기본 타입 캐스팅 없이 `req.user`를 그대로 할당합니다. `user.id` 같은 필드에 접근해야 한다면 `object` 대신 애플리케이션 전용 사용자 타입을 사용합니다.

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

이 예시에서는 `price`와 `quantity`가 먼저 바인딩되고, 그 다음 `total`이 계산됩니다.

#### 값이 없을 때

값이 `undefined` 또는 `null`이면 express-cargo는 아래 순서로 처리합니다:

1. `@Default(value)`가 있으면 기본값을 사용합니다.
2. `@Optional()`이 있으면 property를 `null`로 설정합니다.
3. 둘 다 없으면 required field 에러를 추가합니다.

위 값 없음 처리 경로에 들어가면 해당 필드의 남은 transform과 validation 단계는 건너뜁니다.

### 타입 헬퍼 데코레이터

| 데코레이터                              | 설명                                                | 예시                                |
|------------------------------------|---------------------------------------------------|-----------------------------------|
| `@Type(typeFn, options?)`          | 입력 데이터를 어떤 클래스 인스턴스로 변환할지 정의합니다. (다형성 및 순환 참조 지원) | `@Type(() => User) user!: User`   |
| `@List(elementType)`               | 배열 요소 타입 지정                                       | `@List(String) tags!: string[]`   |
| `@Enum(enumObj: object, message?)` | 값을 `enumObj`의 멤버로 매핑하고, 멤버가 아닌 값은 거부              | `@Enum(UserRole) role!: UserRole` |

> 한 필드에는 타입 헬퍼를 하나만 적용할 수 있습니다. `@Enum`은 자체 트랜스포머를 설치하므로 `@Transform`과 함께 쓸 수 없고, `@Each`로 감쌀 수도 없습니다. 자세한 내용은 [타입 헬퍼 데코레이터](https://beyond-imagination.github.io/express-cargo/ko/decorators/type-helpers) 문서를 참고하세요.

### 값 누락 처리 데코레이터

| 데코레이터             | 설명                    | 예시                           |
|-------------------|-----------------------|------------------------------|
| `@Optional()`     | 값이 없는 경우 밸리데이션을 하지 않음 | `@Optional() value?: number` |
| `@Default(value)` | 필드가 없을 때 기본값 설정       | `@Default(0) count!: number` |

> 한 필드에는 값 누락 처리 전략을 하나만 적용할 수 있습니다. `@Optional`과 `@Default`는 함께 쓸 수 없습니다.

### Temporal (Node.js 26+)

Node.js 26 이상에서는 기본 내장 [`Temporal`](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Temporal) 타입을 필드에 쓸 수 있습니다.
`Instant`, `ZonedDateTime`, `PlainDateTime`, `PlainDate`, `PlainTime`, `PlainYearMonth`, `PlainMonthDay`, `Duration`을 지원합니다.
문자열은 `Temporal.X.from()`으로 읽고, 요청 본문에서는 `{ "year": 2026, "month": 3, "day": 1 }` 같은 객체도 받습니다.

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

> Node.js 20~24에서 `Date`는 그대로 동작합니다. Temporal 필드를 선언한 DTO는 앱 시작 시 `CargoSchemaError`를 냅니다. Temporal 폴리필은 지원하지 않습니다. TypeScript는 6.0부터 Temporal 타입을 제공합니다(`"lib": ["ESNext"]`). 입력 형식, 검증기, 주의할 점은 [Temporal 가이드](https://beyond-imagination.github.io/express-cargo/ko/advanced/temporal)를 참고하세요.

### 에러 처리

```ts
import { setCargoErrorHandler, CargoValidationError } from 'express-cargo'

// 커스텀 에러 핸들러
setCargoErrorHandler((err, req, res, next) => {
    if (err instanceof CargoValidationError) {
        res.status(400).json({
        error: 'Validation failed',
        details: err.errors.map(e => ({
                field: e.field,
                message: e.name
            }))
        })
    } else {
        next(err)
    }
})
```

## 라이선스

MIT
