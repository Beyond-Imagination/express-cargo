# 拒绝未定义的字段

默认情况下，类中未声明的请求字段会被忽略。如果客户端把可选字段 `email` 误写成 `emial`，请求仍会成功，拼写错误很难被发现。在路由上设置 `unknownFields: 'reject'` 后，这类字段会作为错误报告。

## 用法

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

现在发送 `{ "emial": "a@b.com" }` 会以 `CargoValidationError` 失败，其 `errors` 如下：

```json
[{ "name": "CargoFieldError", "field": "emial", "message": "emial is not allowed" }]
```

## 检查范围

- 检查 **`req.body`**、**`req.query`** 和**上传的文件**。不检查路径参数、请求头和会话。
- **嵌套对象和数组**也会被检查。错误的 `field` 包含完整路径，例如 `items[1].nmae`。
- 以**来源键**而不是属性名为准：`@Body('user_email') email` 只接受 `user_email`。

## 注意事项

- `@Virtual` 字段的值由计算得出，因此请求中的同名值会被拒绝。
- 仅在 `@Request` 函数中读取的键（例如 `req.body.token`）会被视为未定义。请同时用来源装饰器声明它。
- `@Type` 的 `discriminator` 属性始终允许。仅由 `@Type` 解析函数读取的属性必须在返回的类中声明。
- 如果一个路由绑定多个类，则使用此选项的每个类都必须声明请求的所有字段。
