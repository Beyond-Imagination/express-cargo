# 验证装饰器

Express-Cargo 使用装饰器验证绑定到类的传入请求数据。

验证不是由独立的 `validate` 函数执行的。它被集成到 `bindingCargo` 中间件中，并在请求生命周期内自动验证数据。

`@Enum` 同样会检查字段的值，但它属于类型助手分类，而不是下面的验证器。它记录在[类型助手装饰器](./type-helpers.md)中，当你使用 `@Each` 时这个区别就会体现出来。

## 数字验证器

### `@Min(value: number)`

验证数字大于或等于指定的最小值。

- **`value`**：允许的最小值。

### `@Max(value: number)`

验证数字小于或等于指定的最大值。

- **`value`**：允许的最大值。

### `@Range(min: number, max: number)`

验证数字位于指定范围内，包含最小值和最大值。

- **`min`**：允许的最小值。
- **`max`**：允许的最大值。

## 字符串验证器

### `@Contains(seed: string)`

验证字符串包含指定子字符串。

- **`seed`**：字符串中必须包含的子字符串。
- **`message`**（可选）：验证失败时显示的错误消息。省略时使用默认消息。

### `@Prefix(value: string)`

验证字符串以指定前缀开头。

- **`value`**：必需的起始文本。

### `@Suffix(value: string)`

验证字符串以指定后缀结尾。

- **`value`**：必需的结尾文本。

### `@Length(value: number)`

验证被装饰字符串的长度恰好等于指定值。

- **`value`**：所需的精确字符长度。

### `@MaxLength(value: number)`

验证被装饰字符串的长度不超过指定最大值。

- **`value`**：允许的最大字符长度。

### `@MinLength(value: number)`

验证被装饰字符串的长度至少为指定最小值。

- **`value`**：允许的最小字符长度。

### `@Regexp(pattern: RegExp, message?: string)`

验证被装饰字段匹配指定正则表达式模式。
该装饰器适合强制执行 email、电话号码等格式规则。

- **`pattern`**：用于测试字段值的 RegExp 对象。值匹配该模式时即为有效。
- **`message`**（可选）：验证失败时显示的错误消息。省略时使用默认消息。

### `@Email()`

验证被装饰属性是有效的 email 地址。

### `@Alpha(message?: string)`

验证被装饰字段只包含字母字符（大写或小写英文字母，A-Z / a-z）。

- **`message`**（可选）：验证失败时显示的错误消息。省略时使用默认消息。

### `@Uuid(version?: 'v1' | 'v3' | 'v4' | 'v5', message?: string)`

验证被装饰字段是有效的 UUID 字符串，并可选地限制为特定版本（v1、v3、v4 或 v5）。

- **`version`**（可选）：要验证的特定 UUID 版本。省略时会验证 v1、v3、v4 或 v5。
- **`message`**（可选）：验证失败时显示的错误消息。省略时使用默认消息。

### `@Alphanumeric(message?: string)`

验证被装饰字段只包含字母数字字符（英文字母和数字，A-Z、a-z、0-9）。

- **`message`**（可选）：验证失败时显示的错误消息。省略时使用默认消息。

### `@IsUppercase(message?: string)`

验证被装饰字段只包含大写字符。

- **`message`**（可选）：验证失败时显示的错误消息。省略时使用默认消息。

### `@IsLowercase(message?: string)`

验证被装饰字段只包含小写字符。

- **`message`**（可选）：验证失败时显示的错误消息。省略时使用默认消息。

### `@IsJwt(message?: string)`

验证被装饰字段符合 JWT 格式（`header.payload.signature`）。每一部分都必须由 Base64URL 字符组成（A-Z、a-z、0-9、`-`、`_`）。该装饰器只检查格式，不验证签名或 token 有效性。

- **`message`**（可选）：验证失败时显示的错误消息。省略时使用默认消息。

### `@IsUrl(options?: IsUrlOptions, message?: string)`

验证被装饰字段是有效 URL。默认允许 `http`、`https` 和 `ftp` 协议。

- **`options`**（可选）：
  - **`protocols`**：允许的协议数组。默认为 `['http', 'https', 'ftp']`。
- **`message`**（可选）：验证失败时显示的错误消息。省略时使用默认消息。

### `@IsPhoneNumber(region?: CountryCode, message?: string)`

验证被装饰字段是有效电话号码。使用 [libphonenumber-js](https://github.com/catamphetamine/libphonenumber-js) 实现跨国家的准确验证。

提供 region 时，会接受本地格式（不带国家码）。未提供 region 时，号码必须包含国家码（例如 `+82`）。如果号码包含以 `+` 开头的国家码前缀，则会忽略 region 参数，并根据号码自身的国家码进行验证。

- **`region`**（可选）：ISO 3166-1 alpha-2 地区代码（例如 `'KR'`、`'US'`）。省略时，号码必须为国际格式。
- **`message`**（可选）：验证失败时显示的错误消息。省略时使用默认消息。

### `@IsTimeZone(message?: string)`

验证被装饰字段是有效的 IANA 时区标识符（例如 `Asia/Seoul`、`America/New_York`、`UTC`）。使用内置 `Intl` API 进行验证，不需要外部依赖。

- **`message`**（可选）：验证失败时显示的错误消息。省略时使用默认消息。

### `@IsHexColor(message?: string)`

验证被装饰字段是有效的十六进制颜色代码。支持 `#RGB`、`#RGBA`、`#RRGGBB` 和 `#RRGGBBAA` 格式（大小写不敏感）。必须包含 `#` 前缀。

- **`message`**（可选）：验证失败时显示的错误消息。省略时使用默认消息。

### `@IsHexadecimal(message?: string)`

验证被装饰字段是十六进制数字。值只能包含 `0-9` 和 `a-f` 字符（大小写不敏感）。也允许 `0x` 前缀。

- **`message`**（可选）：验证失败时显示的错误消息。省略时使用默认消息。

### `@IsHash(algorithm: HashAlgorithm, message?: string)`

验证被装饰字段是给定算法的有效 hash 字符串。支持的算法：`md5`、`sha1`、`sha256`、`sha384`、`sha512`、`crc32`、`crc32b`。值必须是长度与算法要求完全一致的十六进制字符串。

- **`algorithm`**：用于验证的 hash 算法。
- **`message`**（可选）：验证失败时显示的错误消息。省略时使用默认消息。

## 比较验证器

### `@Equal(value: any)`

验证值与指定值严格相等（`===`）。日期和 Temporal 值按值比较，所以表示同一时刻的两个 `Date` 相等。

- **`value`**：要比较的值。

### `@NotEqual(value: any)`

验证值与指定值严格不相等（`!==`）。日期和 Temporal 值按值比较。

- **`value`**：要比较的值。

### `@IsTrue()`

验证被装饰的属性为 true。

### `@IsFalse()`

验证被装饰的属性为 false。

### `@OneOf(values: any[])`

验证输入值是指定值集合中的一个。日期和 Temporal 值会与持有相同值的选项匹配。

- **`values`**：允许值数组。

### `@Validate(validateFn: (value: unknown) => boolean, message?: string)`

使用自定义验证函数验证值。
该装饰器提供灵活性，可实现内置验证器之外的验证逻辑。

- **`validateFn`**：接收字段值并在有效时返回 true、无效时返回 false 的函数。
- **`message`**（可选）：验证失败时显示的错误消息。省略时使用默认消息。

## 日期验证器

这些验证器接受 `Date`，在 Node.js 26 或更高版本中还接受内置的 `Temporal` 类型。Temporal 类型、输入格式和运行环境要求请参阅 [Temporal](../advanced/temporal.md)。

### `@MinDate(min: Date | Temporal | (() => Date | Temporal), message?: string)`

验证被装饰字段不早于给定的最小值。接受固定值或返回该值的函数，以支持动态比较。

- **`min`**：允许的最小值：`Date` 字段使用 `Date`，Temporal 字段使用该字段类型的 Temporal 值，例如 `Temporal.PlainDate` 字段使用 `Temporal.PlainDate`。
- **`message`**（可选）：验证失败时显示的错误消息。省略时使用默认消息，例如 `startsAt must be on or after 09:00:00`。

如果固定边界永远无法与字段比较，例如 `Date` 字段上的日期字符串或 `Invalid Date`，或者 `PlainDate` 字段上的 `PlainDateTime`，调用 `bindingCargo()` 时会抛出 `CargoSchemaError`。

### `@MaxDate(max: Date | Temporal | (() => Date | Temporal), message?: string)`

验证被装饰字段不晚于给定的最大值。接受固定值或返回该值的函数，以支持动态比较。

- **`max`**：允许的最大值，类型要求与 `@MinDate` 相同。
- **`message`**（可选）：验证失败时显示的错误消息。省略时使用默认消息，例如 `startsAt must be on or before 18:00:00`。

### `@MinDuration(min: Temporal.Duration | string, message?: string)`

验证 `Temporal.Duration` 字段不小于给定的最小值。需要 Node.js 26 或更高版本。

- **`min`**：最小值，可以是 `Temporal.Duration`，也可以是 `'PT5M'` 这样的 ISO 8601 duration 字符串。不允许使用年、月、周，因为它们的长度不固定；请用 `'P30D'` 代替 `'P1M'`。
- **`message`**（可选）：值低于最小值时显示的错误消息。省略时使用默认消息，例如 `length must be at least PT5M`。

以年、月或周给出的值会以 `<field> must be given in days or smaller units, such as P7D, not in years, months or weeks` 失败。

### `@MaxDuration(max: Temporal.Duration | string, message?: string)`

验证 `Temporal.Duration` 字段不大于给定的最大值。需要 Node.js 26 或更高版本。

- **`max`**：最大值，形式与 `@MinDuration` 相同。
- **`message`**（可选）：值高于最大值时显示的错误消息。省略时使用默认消息，例如 `length must be at most PT2H`。

Duration 可以为负，所以只有 `@MaxDuration` 的字段会接受 `-PT1H`。如需拒绝负值，请添加 `@MinDuration('PT0S')`。

## 数组验证器

### `@ListContains(values: any[], comparator?: (expected, actual) => boolean, message?: string)`

验证数组包含所有指定值。支持原始值、对象、Date 和混合类型。

- **`values`**：数组中必须存在的值。
- **`comparator`**（可选）：自定义比较函数 `(expected, actual) => boolean`。提供后，所有比较都会委托给该函数，包括原始值。
- **`message`**（可选）：验证失败时显示的错误消息。省略时使用默认消息。

> **警告**：对象比较默认使用深度相等。当 `values` 包含许多对象或深层嵌套结构时，性能可能下降。可以考虑使用 `comparator` 来获得更高效或更灵活的比较。

### `@ListNotContains(values: any[], comparator?: (expected, actual) => boolean, message?: string)`

验证数组不包含任何指定值。支持原始值、对象、Date 和混合类型。

- **`values`**：数组中不得存在的值。
- **`comparator`**（可选）：自定义比较函数 `(expected, actual) => boolean`。提供后，所有比较都会委托给该函数，包括原始值。
- **`message`**（可选）：验证失败时显示的错误消息。省略时使用默认消息。

> **警告**：对象比较默认使用深度相等。当 `values` 包含许多对象或深层嵌套结构时，性能可能下降。可以考虑使用 `comparator` 来获得更高效或更灵活的比较。

### `@ListMaxSize(max: number, message?: string)`

验证数组包含的元素数量不超过指定数量。

- **`max`**：数组允许的最大元素数量。
- **`message`**（可选）：验证失败时显示的错误消息。省略时使用默认消息。

### `@ListMinSize(min: number, message?: string)`

验证数组包含的元素数量至少达到指定数量。

- **`min`**：数组允许的最小元素数量。
- **`message`**（可选）：验证失败时显示的错误消息。省略时使用默认消息。

### `@Each(...args: (Validator | Function)[])`

验证数组中的每个独立元素。它可以接收其他验证装饰器或自定义验证函数。

- `args`：验证装饰器（例如 @Min(5)）或自定义函数 `(value: any) => boolean`。

`@Each` 只能包裹验证装饰器。传入来源、类型助手、缺失值、转换或跨字段装饰器都会在注册路由时被拒绝——例如 `@Each(Enum(UserRole))` 会以 `@Each cannot wrap type-helper decorator(s): @Enum` 失败。

## 跨字段验证器

跨字段验证器会在对象的所有字段绑定完成后执行，因此被引用的字段可以声明在类中的任意位置，包括 `@Virtual` 字段。空数组视为没有值。

### `@With(fieldName: string, message?: string)`

验证如果被装饰字段有值，则指定目标字段（fieldName）也必须有值，从而在两个字段之间建立必需依赖关系。

- **`fieldName`**：当被装饰字段有值时，也必须有值的目标字段名称。
- **`message`**（可选）：验证失败时显示的错误消息。省略时使用默认消息。

### `@Without(fieldName: string, message?: string)`

验证如果被装饰属性有值，则指定目标属性不得有值，从而在两个属性之间建立互斥关系。

- **`fieldName`**：当被装饰字段有值时必须为空的目标属性名称。
- **`message`**（可选）：验证失败时显示的错误消息。省略时使用默认消息。

## 使用示例

下面是一个在 Express 应用中使用验证装饰器的完整示例。

```typescript
import express, { Request, Response, NextFunction } from 'express'
import { bindingCargo, getCargo, Body, Min, Max, Suffix, CargoValidationError } from 'express-cargo'

// 1. 定义包含来源和验证规则的类
class CreateAssetRequest {
    @Body('name')
    assetName!: string

    @Body('type')
    @Suffix('.png')
    assetType!: string

    @Body('quantity')
    @Min(1)
    @Max(100)
    quantity!: number
}

const app = express()
app.use(express.json())

// 2. 将 bindingCargo 中间件应用到路由
app.post('/assets', bindingCargo(CreateAssetRequest), (req: Request, res: Response) => {
    // 3. 如果验证成功，使用 getCargo 访问数据
    const assetData = getCargo<CreateAssetRequest>(req)
    res.json({
        message: 'Asset created successfully!',
        data: assetData,
    })
})

// 4. 添加错误处理中间件以捕获验证错误
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof CargoValidationError) {
        res.status(400).json({
            message: 'Validation Failed',
            errors: err.errors.map(e => e.message),
        })
    } else {
        next(err)
    }
})

/*
要测试此端点，请向 /assets 发送 POST 请求。

有效请求 body 示例：
{
    "name": "My-Asset",
    "type": "icon.png",
    "quantity": 10
}

无效请求 body 示例：
{
    "name": "My-Asset",
    "type": "icon.jpg", // 未通过 @Suffix('.png')
    "quantity": 101     // 未通过 @Max(100)
}
*/
```

验证失败会以 `CargoValidationError` 抛出，就像示例中的第 4 步那样。错误类型、推荐的 `setCargoErrorHandler` 方式以及响应示例请参见[错误处理](../examples/validation-errors.md)。
