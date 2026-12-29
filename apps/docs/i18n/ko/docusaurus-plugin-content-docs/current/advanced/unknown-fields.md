# 정의되지 않은 필드 거부

기본적으로 클래스에 선언하지 않은 요청 필드는 무시됩니다. 선택 필드인 `email`을 `emial`로 잘못 보내도 요청이 성공하므로 오타를 알아채기 어렵습니다. 라우트에 `unknownFields: 'reject'`를 지정하면 이런 필드를 오류로 보고합니다.

## 사용법

```typescript
import { Body, Optional, Query, bindingCargo } from 'express-cargo'

class UpdateUserRequest {
    @Body()
    @Optional()
    email?: string

    @Query()
    @Optional()
    notify?: boolean
}

app.patch('/users/me', bindingCargo(UpdateUserRequest, { unknownFields: 'reject' }), handler)
```

이제 `{ "emial": "a@b.com" }`을 보내면 `CargoValidationError`로 실패하며, `errors`는 다음과 같습니다.

```json
[{ "name": "CargoFieldError", "field": "emial", "message": "emial is not allowed" }]
```

## 검사 대상

- **`req.body`**, **`req.query`**, **업로드된 파일**을 검사합니다. 경로 파라미터, 헤더, 세션은 검사하지 않습니다.
- **중첩 객체와 배열**도 검사합니다. 오류의 `field`에는 `items[1].nmae`처럼 전체 경로가 담깁니다.
- 프로퍼티 이름이 아니라 **소스 키**를 기준으로 합니다. `@Body('user_email') email`은 `user_email`만 허용합니다.

## 참고 사항

- `@Virtual` 필드는 값을 계산해서 채우므로, 요청에 같은 이름의 값이 있으면 거부됩니다.
- `req.body.token`처럼 `@Request` 함수 안에서만 읽는 키는 정의되지 않은 필드로 취급됩니다. 소스 데코레이터로도 선언하세요.
- `@Type`의 `discriminator` 프로퍼티는 항상 허용됩니다. `@Type` 리졸버 함수에서만 읽는 프로퍼티는 반환되는 클래스에 선언해야 합니다.
- 한 라우트에서 여러 클래스를 바인딩한다면, 이 옵션을 쓰는 각 클래스가 요청의 모든 필드를 선언해야 합니다.
