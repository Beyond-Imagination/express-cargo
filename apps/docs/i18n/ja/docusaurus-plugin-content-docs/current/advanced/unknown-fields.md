# 未定義フィールドの拒否

デフォルトでは、クラスに宣言されていないリクエストフィールドは無視されます。任意フィールドの `email` を `emial` と誤って送信してもリクエストは成功するため、タイプミスに気づきにくくなります。ルートに `unknownFields: 'reject'` を指定すると、こうしたフィールドをエラーとして報告します。

## 使い方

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

`{ "emial": "a@b.com" }` を送信すると `CargoValidationError` で失敗し、`errors` は次のようになります。

```json
[{ "name": "CargoFieldError", "field": "emial", "message": "emial is not allowed" }]
```

## チェック対象

- **`req.body`**、**`req.query`**、**アップロードされたファイル**をチェックします。パスパラメータ、ヘッダー、セッションはチェックしません。
- **ネストしたオブジェクトと配列**もチェックします。エラーの `field` には `items[1].nmae` のような完全なパスが入ります。
- プロパティ名ではなく**ソースキー**で判定します。`@Body('user_email') email` は `user_email` のみを受け付けます。

## 注意事項

- `@Virtual` フィールドの値は計算されるため、リクエストに同名の値があると拒否されます。
- `req.body.token` のように `@Request` 関数の中だけで読み取るキーは未定義として扱われます。ソースデコレータでも宣言してください。
- `@Type` の `discriminator` プロパティは常に許可されます。`@Type` のリゾルバー関数だけが読み取るプロパティは、返されるクラスに宣言する必要があります。
- 1 つのルートで複数のクラスをバインドする場合、このオプションを使う各クラスがリクエストのすべてのフィールドを宣言する必要があります。
