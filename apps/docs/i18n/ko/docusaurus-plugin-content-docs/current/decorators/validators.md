---
id: validators
title: 유효성 검사 데코레이터
---

# 유효성 검사 데코레이터 (Validation Decorators)

**Express-Cargo**는 요청 데이터가 클래스에 바인딩될 때 데코레이터를 사용하여 해당 데이터를 검증합니다.

유효성 검사는 독립적인 `validate` 함수에 의해 수행되지 않습니다. 대신, `bindingCargo` 미들웨어에 통합되어 있어 요청 처리 과정에서 자동으로 유효성 검사를 수행합니다.

`@Enum`도 필드 값을 검사하지만, 아래의 검증 데코레이터가 아니라 타입 헬퍼 카테고리에 속합니다. [타입 헬퍼 데코레이터](./type-helpers.md) 문서에서 다루며, 이 차이는 `@Each`를 쓸 때 드러납니다.

## 숫자 검증자

### `@Min(value: number)`

숫자가 지정된 최소값 이상인지 검증합니다.

* **`value`**: 허용되는 최소값

### `@Max(value: number)`

숫자가 지정된 최대값 이하인지 검증합니다.

* **`value`**: 허용되는 최대값

### `@Range(min: number, max: number)`

숫자가 지정된 최소값과 최대값 범위 내에 포함되는지 검증합니다.

* **`min`**: 허용되는 최소값

* **`max`**: 허용되는 최대값

## 문자열 검증자

### `@Contains(seed: string)`

문자열이 지정된 부분 문자열을 포함하는지 검증합니다.

* **`seed`**: 문자열에 반드시 포함되어야 하는 부분 문자열
* **`message`** (선택): 검증 실패 시 표시할 오류 메시지. 생략하면 기본 메시지가 사용됩니다.

### `@Prefix(value: string)`

문자열이 지정된 접두사로 시작하는지 검증합니다.

* **`value`**: 요구되는 시작 문자열

### `@Suffix(value: string)`

문자열이 지정된 접미사로 끝나는지 검증합니다.

* **`value`**: 요구되는 종료 문자열

### `@Length(value: number)`

문자열의 길이가 지정된 값과 정확히 일치하는지 검증합니다.

- **`value`**: 문자열 길이

### `@MaxLength(value: number)`

문자열의 길이가 지정된 최대값을 초과하지 않는지 검증합니다.

- **`value`**: 허용되는 최대 문자 길이

### `@MinLength(value: number)`

문자열의 길이가 지정된 최소값 이상인지 검증합니다.

- **`value`**: 허용되는 최소 문자 길이

### `@Regexp(pattern: RegExp, message?: string)`

값이 지정된 정규식 패턴과 일치하는지 검증합니다.
이 데코레이터는 이메일, 휴대폰 번호 등 특정 형식을 강제할 때 유용합니다.

- **`pattern`**: 필드 값을 검사할 RegExp 객체. 값이 패턴과 일치하면 유효하다고 판단합니다.
- **`message`** (선택 사항): 검증 실패 시 표시할 메시지. 생략하면 기본 메시지가 사용됩니다.

### `@Email()`

값이 유효한 이메일 주소인지 검증합니다.

### `@Alpha(message?: string)`

값이 알파벳 문자만(대문자 또는 소문자 영어 문자, A–Z / a–z) 포함하고 있는지 확인합니다.

- **`message`** (선택 사항): 검증 실패 시 표시할 메시지. 생략하면 기본 메시지가 사용됩니다.

### `@Uuid(version?: 'v1' | 'v3' | 'v4' | 'v5', message?: string)`

데코레이터가 적용된 필드가 유효한 UUID 문자열인지 검증하며, 선택적으로 특정 버전(v1, v3, v4 또는 v5)으로 제한할 수 있습니다.

- **`version`** (선택 사항): 유효성을 검사할 특정 UUID 버전입니다. 생략하면 v1, v3, v4, v5 버전 모두에 대해 검증합니다.
- **`message`** (선택 사항): 검증 실패 시 표시할 메시지. 생략하면 기본 메시지가 사용됩니다.

### `@Alphanumeric(message?: string)`

데코레이터가 적용된 필드에 알파벳 문자 및 숫자(A–Z, a–z, 0–9)만 포함되어 있는지 검증합니다.

- **`message`** (선택 사항): 검증 실패 시 표시할 메시지. 생략하면 기본 메시지가 사용됩니다.

### `@IsUppercase(message?: string)`

데코레이터가 적용된 필드에 대문자만 포함되어 있는지 검증합니다.

- **`message`** (선택 사항): 검증 실패 시 표시할 메시지. 생략하면 기본 메시지가 사용됩니다.

### `@IsLowercase(message?: string)`

데코레이터가 적용된 필드에 소문자만 포함되어 있는지 검증합니다.

- **`message`** (선택 사항): 검증 실패 시 표시할 메시지. 생략하면 기본 메시지가 사용됩니다.

### `@IsJwt(message?: string)`

데코레이터가 적용된 필드가 JWT 형식(`header.payload.signature`)을 따르는지 검증합니다. 각 파트는 Base64URL 문자(A-Z, a-z, 0-9, `-`, `_`)로 구성되어야 합니다. 이 데코레이터는 형식만 검사하며, 서명의 유효성은 확인하지 않습니다.

- **`message`** (선택 사항): 검증 실패 시 표시할 메시지. 생략하면 기본 메시지가 사용됩니다.

### `@IsUrl(options?: IsUrlOptions, message?: string)`

데코레이터가 적용된 필드가 유효한 URL인지 검증합니다. 기본적으로 `http`, `https`, `ftp` 프로토콜을 허용합니다.

- **`options`** (선택 사항):
  - **`protocols`**: 허용할 프로토콜 배열. 기본값은 `['http', 'https', 'ftp']`.
- **`message`** (선택 사항): 검증 실패 시 표시할 메시지. 생략하면 기본 메시지가 사용됩니다.

### `@IsPhoneNumber(region?: CountryCode, message?: string)`

데코레이터가 적용된 필드가 유효한 전화번호인지 검증합니다. [libphonenumber-js](https://github.com/catamphetamine/libphonenumber-js)를 사용해 전 세계 모든 국가의 번호를 정확하게 검증합니다.

지역 코드를 지정하면 국가 코드 없는 로컬 형식도 허용됩니다. 지역 코드를 생략하면 국가 코드 포함(예: `+82`) 국제 형식이어야 합니다. `+`로 시작하는 번호는 region 파라미터와 무관하게 번호 자체의 국가 코드로 검증됩니다.

- **`region`** (선택 사항): ISO 3166-1 alpha-2 지역 코드(예: `'KR'`, `'US'`). 생략하면 국제 형식이 요구됩니다.
- **`message`** (선택 사항): 검증 실패 시 표시할 메시지. 생략하면 기본 메시지가 사용됩니다.

### `@IsTimeZone(message?: string)`

데코레이터가 적용된 필드가 유효한 IANA 타임존 식별자인지 검증합니다(예: `Asia/Seoul`, `America/New_York`, `UTC`). 내장 `Intl` API를 사용하여 검증하므로 외부 의존성이 필요 없습니다.

- **`message`** (선택 사항): 검증 실패 시 표시할 메시지. 생략하면 기본 메시지가 사용됩니다.

### `@IsHexColor(message?: string)`

데코레이터가 적용된 필드가 유효한 16진수 색상 코드인지 검증합니다. `#RGB`, `#RGBA`, `#RRGGBB`, `#RRGGBBAA` 형식을 지원합니다(대소문자 구분 없음). `#` 접두사가 필요합니다.

- **`message`** (선택 사항): 검증 실패 시 표시할 메시지. 생략하면 기본 메시지가 사용됩니다.

### `@IsHexadecimal(message?: string)`

데코레이터가 적용된 필드가 16진수 숫자인지 검증합니다. `0-9` 및 `a-f` 문자(대소문자 구분 없음)만 허용됩니다. `0x` 접두사도 허용됩니다.

- **`message`** (선택 사항): 검증 실패 시 표시할 메시지. 생략하면 기본 메시지가 사용됩니다.

### `@IsHash(algorithm: HashAlgorithm, message?: string)`

데코레이터가 적용된 필드가 주어진 해시 알고리즘에 대한 유효한 해시 문자열인지 검증합니다. 지원 알고리즘: `md5`, `sha1`, `sha256`, `sha384`, `sha512`, `crc32`, `crc32b`. 값은 알고리즘이 요구하는 정확한 길이의 16진수 문자열이어야 합니다.

- **`algorithm`**: 검증할 해시 알고리즘.
- **`message`** (선택 사항): 검증 실패 시 표시할 메시지. 생략하면 기본 메시지가 사용됩니다.

## 비교 검증자

### `@Equal(value: any)`

입력 값이 주어진 값과 정확히 일치하는지(`===`) 검증합니다. 날짜와 Temporal 값은 값으로 비교하므로, 같은 시각의 `Date` 두 개는 같습니다.

* **`value`**: 비교 대상 값

### `@NotEqual(value: any)`

입력 값이 주어진 값과 정확히 일치하지 않는지(`!==`) 검증합니다. 날짜와 Temporal 값은 값으로 비교합니다.

* **`value`**: 비교 대상 값

### `@IsTrue()`

주어진 값이 `true` 인지 검증합니다.

### `@IsFalse()`

주어진 값이 `false` 인지 검증합니다.

### `@OneOf(values: any[])`

입력 값이 지정된 값 중 하나인지 검증합니다. 날짜와 Temporal 값은 같은 값을 가진 항목과 일치합니다.

- **`values`**: 허용되는 값들의 배열

### `@Validate(validateFn: (value: unknown) => boolean, message?: string)`

사용자 정의 검증 함수를 사용해 값을 검증합니다.
이 데코레이터를 사용하면 기본 제공 데코레이터를 넘어서는 유연한 검증 로직을 구현할 수 있습니다.

- **`validateFn`**: 필드 값을 받아서 유효하면 true, 그렇지 않으면 false를 반환하는 함수
- **`message`** (선택 사항): 검증 실패 시 표시할 메시지. 생략하면 기본 메시지가 사용됩니다.

## 날짜 검증자

이 검증자들은 `Date`를 받고, Node.js 26 이상에서는 기본 내장 `Temporal` 타입도 받습니다. Temporal 타입, 입력 형식, 런타임 요구 사항은 [Temporal](../advanced/temporal.md)을 참고하세요.

### `@MinDate(min: Date | Temporal | (() => Date | Temporal), message?: string)`

데코레이터가 적용된 필드가 주어진 최솟값과 같거나 이후인지 검증합니다. 고정 값 또는 동적 비교를 위해 값을 반환하는 함수를 받습니다.

- **`min`**: 허용되는 최솟값. `Date` 필드에는 `Date`, Temporal 필드에는 필드와 같은 타입의 값(예: `Temporal.PlainDate` 필드에는 `Temporal.PlainDate`)을 씁니다.
- **`message`** (선택 사항): 검증 실패 시 표시할 메시지. 생략하면 `startsAt must be on or after 09:00:00` 같은 기본 메시지가 사용됩니다.

필드와 비교할 수 없는 고정 기준값(예: `Date` 필드의 날짜 문자열이나 `Invalid Date`, `PlainDate` 필드의 `PlainDateTime`)은 `bindingCargo()`를 호출할 때 `CargoSchemaError`를 던집니다.

### `@MaxDate(max: Date | Temporal | (() => Date | Temporal), message?: string)`

데코레이터가 적용된 필드가 주어진 최댓값과 같거나 이전인지 검증합니다. 고정 값 또는 동적 비교를 위해 값을 반환하는 함수를 받습니다.

- **`max`**: 허용되는 최댓값. 종류는 `@MinDate`와 같습니다.
- **`message`** (선택 사항): 검증 실패 시 표시할 메시지. 생략하면 `startsAt must be on or before 18:00:00` 같은 기본 메시지가 사용됩니다.

### `@MinDuration(min: Temporal.Duration | string, message?: string)`

`Temporal.Duration` 필드가 주어진 최솟값 이상인지 검증합니다. Node.js 26 이상이 필요합니다.

- **`min`**: `Temporal.Duration` 또는 `'PT5M'` 같은 ISO 8601 기간 문자열로 준 최솟값. 년·월·주는 길이가 일정하지 않아 쓸 수 없습니다. `'P1M'` 대신 `'P30D'`를 쓰세요.
- **`message`** (선택 사항): 값이 최솟값보다 작을 때 표시할 메시지. 생략하면 `length must be at least PT5M` 같은 기본 메시지가 사용됩니다.

년·월·주 단위로 들어온 값은 `<필드> must be given in days or smaller units, such as P7D, not in years, months or weeks` 오류를 냅니다.

### `@MaxDuration(max: Temporal.Duration | string, message?: string)`

`Temporal.Duration` 필드가 주어진 최댓값 이하인지 검증합니다. Node.js 26 이상이 필요합니다.

- **`max`**: 최댓값. 형식은 `@MinDuration`과 같습니다.
- **`message`** (선택 사항): 값이 최댓값보다 클 때 표시할 메시지. 생략하면 `length must be at most PT2H` 같은 기본 메시지가 사용됩니다.

Duration은 음수일 수 있어서 `@MaxDuration`만 붙인 필드는 `-PT1H`를 받습니다. 음수를 막으려면 `@MinDuration('PT0S')`를 함께 쓰세요.

## 배열 검증자

### `@ListContains(values: any[], comparator?: (expected, actual) => boolean, message?: string)`

배열이 지정된 모든 값을 포함하는지 검증합니다. 원시값, 객체, Date 및 혼합 타입을 지원합니다.

- **`values`**: 배열에 반드시 포함되어야 하는 값들입니다.
- **`comparator`** (선택): 커스텀 비교 함수 `(expected, actual) => boolean`. 제공된 경우 원시값을 포함한 모든 비교가 이 함수에 위임됩니다.
- **`message`** (선택): 검증 실패 시 표시할 오류 메시지입니다. 생략하면 기본 메시지가 사용됩니다.

> **주의**: 객체 비교는 기본적으로 깊은 동등성(deep equality)을 사용합니다. `values`에 많은 객체나 깊이 중첩된 구조가 포함된 경우 성능이 저하될 수 있습니다. 보다 효율적이거나 유연한 비교를 위해 `comparator` 사용을 고려하세요.

### `@ListNotContains(values: any[], comparator?: (expected, actual) => boolean, message?: string)`

배열이 지정된 값을 포함하지 않는지 검증합니다. 원시값, 객체, Date 및 혼합 타입을 지원합니다.

- **`values`**: 배열에 포함되어서는 안 되는 값들입니다.
- **`comparator`** (선택): 커스텀 비교 함수 `(expected, actual) => boolean`. 제공된 경우 원시값을 포함한 모든 비교가 이 함수에 위임됩니다.
- **`message`** (선택): 검증 실패 시 표시할 오류 메시지입니다. 생략하면 기본 메시지가 사용됩니다.

> **주의**: 객체 비교는 기본적으로 깊은 동등성(deep equality)을 사용합니다. `values`에 많은 객체나 깊이 중첩된 구조가 포함된 경우 성능이 저하될 수 있습니다. 보다 효율적이거나 유연한 비교를 위해 `comparator` 사용을 고려하세요.

### `@ListMaxSize(max: number, message?: string)`

배열의 요소 수가 지정된 최대 개수를 초과하지 않는지 검증합니다.

- **`max`**: 배열에 허용되는 최대 요소 수입니다.
- **`message`** (선택 사항): 검증 실패 시 표시할 메시지. 생략하면 기본 메시지가 사용됩니다.

### `@ListMinSize(min: number, message?: string)`

배열의 요소 수가 지정된 최소 개수보다 부족하지 않는지 검증합니다.

- **`min`**: 배열에 허용되는 최소 요소 수입니다.
- **`message`** (선택 사항): 검증 실패 시 표시할 메시지. 생략하면 기본 메시지가 사용됩니다.

### `@Each(...args: (Validator | Function)[])`

배열의 모든 개별 요소에 대해 지정된 검증 규칙을 적용합니다. 기존의 검증 데코레이터들을 조합하거나, 사용자 정의 함수를 직접 전달할 수 있습니다.

- `args`: `@Min(5)`와 같은 검증 데코레이터 또는 `(value: any) => boolean` 형식의 커스텀 검증 함수를 가변 인자로 전달합니다.

`@Each`는 검증 데코레이터만 감쌀 수 있습니다. 소스·타입 헬퍼·값 누락 처리·변환·필드 간 데코레이터를 넘기면 라우트 등록 시점에 거부됩니다. 예를 들어 `@Each(Enum(UserRole))`은 `@Each cannot wrap type-helper decorator(s): @Enum`으로 실패합니다.

## 필드 간 검증자

필드 간 검증자는 객체의 모든 필드를 바인딩한 뒤에 실행되므로, 참조하는 필드는 클래스 안 어디에 선언해도 됩니다(`@Virtual` 필드 포함). 빈 배열은 값이 없는 것으로 봅니다.

### `@With(fieldName: string, message?: string)`

데코레이터가 적용된 속성이 값을 가질 경우, 지정된 대상 속성 또한 반드시 값을 가지고 있어야 함을 검증하여 두 속성 간에 필수적인 의존 관계를 설정합니다.

- **`fieldName`**: 데코레이터가 적용된 필드에 값이 있을 경우, 값이 존재해야 하는 대상 속성의 이름입니다.
- **`message`** (선택 사항): 검증 실패 시 표시할 메시지. 생략하면 기본 메시지가 사용됩니다.

### `@Without(fieldName: string, message?: string)`

데코레이터가 적용된 속성이 값을 가질 경우, 지정된 대상 속성은 반드시 값이 없어야 함을 검증하여 두 속성 간에 상호 배타적 관계를 설정합니다.

- **`fieldName`**: 데코레이터가 적용된 필드에 값이 있을 경우, 값이 존재해서는 안 되는 대상 속성의 이름입니다.
- **`message`** (선택 사항): 검증 실패 시 표시할 메시지. 생략하면 기본 메시지가 사용됩니다.

## 사용 예시

아래는 Express 애플리케이션에서 유효성 검사 데코레이터를 사용하는 전체 예제입니다.

```ts
import express, { Request, Response, NextFunction } from 'express';
import { bindingCargo, getCargo, Body, Min, Max, Suffix, CargoValidationError } from 'express-cargo';

// 1. 바인딩 및 검증 규칙이 정의된 클래스
class CreateAssetRequest {
    @Body('name')
    assetName!: string;

    @Body('type')
    @Suffix('.png')
    assetType!: string;

    @Body('quantity')
    @Min(1)
    @Max(100)
    quantity!: number;
}

const app = express();
app.use(express.json());

// 2. bindingCargo 미들웨어를 라우트에 적용
app.post('/assets', bindingCargo(CreateAssetRequest), (req: Request, res: Response) => {
    // 3. 검증 성공 시 getCargo로 데이터 접근
    const assetData = getCargo<CreateAssetRequest>(req);
    res.json({
        message: 'Asset created successfully!',
        data: assetData
    });
});

// 4. 유효성 검증 에러 처리용 미들웨어 추가
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof CargoValidationError) {
        res.status(400).json({ 
            message: 'Validation Failed',
            errors: err.errors.map(e => e.message)
        });
    } else {
        next(err);
    }
});

/*
이 엔드포인트를 테스트하려면 /assets 로 POST 요청을 보내세요.

[유효한 요청 예시]
{
    "name": "My-Asset",
    "type": "icon.png",
    "quantity": 10
}

[유효하지 않은 요청 예시]
{
    "name": "My-Asset",
    "type": "icon.jpg", // @Suffix('.png') 실패
    "quantity": 101     // @Max(100) 실패
}
*/
```

검증 실패는 예제의 4번 단계처럼 `CargoValidationError`로 던져집니다. 에러 타입, 권장 방식인 `setCargoErrorHandler`, 응답 예시는 [검증 오류 처리](../examples/validation-errors.md) 문서를 참고하세요.
