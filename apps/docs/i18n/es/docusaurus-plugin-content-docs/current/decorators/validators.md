# Decoradores de validación

Express-Cargo usa decoradores para validar datos entrantes de solicitudes que se enlazan a una clase.

La validación no se realiza mediante una función `validate` independiente. En cambio, está integrada en el middleware `bindingCargo`, que valida automáticamente los datos durante el ciclo de vida de la solicitud.

`@Enum` también comprueba el valor de su campo, pero pertenece a la categoría de ayudantes de tipo y no a los validadores de abajo. Está documentado en [Decoradores de ayuda de tipo](./type-helpers.md), y la diferencia importa cuando recurres a `@Each`.

## Validadores numéricos

### `@Min(value: number)`

Valida que un número sea mayor o igual que el valor mínimo especificado.

- **`value`**: El valor mínimo permitido.

### `@Max(value: number)`

Valida que un número sea menor o igual que el valor máximo especificado.

- **`value`**: El valor máximo permitido.

### `@Range(min: number, max: number)`

Valida que un número esté dentro del rango especificado, incluyendo los valores mínimo y máximo.

- **`min`**: El valor mínimo permitido.
- **`max`**: El valor máximo permitido.

## Validadores de cadenas

### `@Contains(seed: string)`

Valida que la cadena contenga la subcadena especificada.

- **`seed`**: La subcadena que debe estar presente en la cadena.
- **`message`** (opcional): El mensaje de error que se mostrará cuando falle la validación. Si se omite, se usará un mensaje predeterminado.

### `@Prefix(value: string)`

Valida que una cadena empiece con el prefijo especificado.

- **`value`**: El texto inicial requerido.

### `@Suffix(value: string)`

Valida que una cadena termine con el sufijo especificado.

- **`value`**: El texto final requerido.

### `@Length(value: number)`

Valida que la longitud de la cadena decorada sea exactamente el valor especificado.

- **`value`**: La longitud exacta requerida en caracteres.

### `@MaxLength(value: number)`

Valida que la longitud de la cadena decorada no supere el máximo especificado.

- **`value`**: La longitud máxima permitida en caracteres.

### `@MinLength(value: number)`

Valida que la longitud de la cadena decorada sea al menos el mínimo especificado.

- **`value`**: La longitud mínima permitida en caracteres.

### `@Regexp(pattern: RegExp, message?: string)`

Valida que el campo decorado coincida con el patrón de expresión regular especificado.
Este decorador es útil para imponer reglas de formato como correo electrónico, números de teléfono, etc.

- **`pattern`**: Un objeto `RegExp` usado para probar el valor del campo. El valor es válido si coincide con el patrón.
- **`message`** (opcional): El mensaje de error que se mostrará cuando falle la validación. Si se omite, se usará un mensaje predeterminado.

### `@Email()`

Valida que la propiedad decorada sea una dirección de correo electrónico válida.

### `@Alpha(message?: string)`

Valida que el campo decorado contenga solo caracteres alfabéticos (letras inglesas mayúsculas o minúsculas, A–Z / a–z).

- **`message`** (opcional): El mensaje de error que se mostrará cuando falle la validación. Si se omite, se usará un mensaje predeterminado.

### `@Uuid(version?: 'v1' | 'v3' | 'v4' | 'v5', message?: string)`

Valida que el campo decorado sea una cadena UUID válida, opcionalmente restringida a una versión específica (v1, v3, v4 o v5).

- **`version`** (opcional): La versión UUID específica contra la cual validar. Si se omite, valida contra v1, v3, v4 o v5.
- **`message`** (opcional): El mensaje de error que se mostrará cuando falle la validación. Si se omite, se usará un mensaje predeterminado.

### `@Alphanumeric(message?: string)`

Valida que el campo decorado contenga solo caracteres alfanuméricos (letras inglesas y dígitos, A–Z, a–z, 0–9).

- **`message`** (opcional): El mensaje de error que se mostrará cuando falle la validación. Si se omite, se usará un mensaje predeterminado.

### `@IsUppercase(message?: string)`

Valida que el campo decorado contenga solo caracteres en mayúsculas.

- **`message`** (opcional): El mensaje de error que se mostrará cuando falle la validación. Si se omite, se usará un mensaje predeterminado.

### `@IsLowercase(message?: string)`

Valida que el campo decorado contenga solo caracteres en minúsculas.

- **`message`** (opcional): El mensaje de error que se mostrará cuando falle la validación. Si se omite, se usará un mensaje predeterminado.

### `@IsJwt(message?: string)`

Valida que el campo decorado siga el formato JWT (`header.payload.signature`). Cada parte debe consistir en caracteres Base64URL (A-Z, a-z, 0-9, `-`, `_`). Este decorador solo comprueba el formato; no verifica la firma ni la validez del token.

- **`message`** (opcional): El mensaje de error que se mostrará cuando falle la validación. Si se omite, se usará un mensaje predeterminado.

### `@IsUrl(options?: IsUrlOptions, message?: string)`

Valida que el campo decorado sea una URL válida. De forma predeterminada, se permiten los protocolos `http`, `https` y `ftp`.

- **`options`** (opcional):
  - **`protocols`**: Un array de protocolos permitidos. El valor predeterminado es `['http', 'https', 'ftp']`.
- **`message`** (opcional): El mensaje de error que se mostrará cuando falle la validación. Si se omite, se usará un mensaje predeterminado.

### `@IsPhoneNumber(region?: CountryCode, message?: string)`

Valida que el campo decorado sea un número telefónico válido. Usa [libphonenumber-js](https://github.com/catamphetamine/libphonenumber-js) para una validación precisa en todos los países.

Cuando se proporciona una región, se aceptan formatos locales (sin código de país). Cuando no se proporciona región, el número debe incluir un código de país (por ejemplo, `+82`). Si el número incluye un prefijo `+` con código de país, se ignora el parámetro de región y el número se valida contra su propio código de país.

- **`region`** (opcional): Código de región ISO 3166-1 alpha-2 (por ejemplo, `'KR'`, `'US'`). Si se omite, el número debe estar en formato internacional.
- **`message`** (opcional): El mensaje de error que se mostrará cuando falle la validación. Si se omite, se usará un mensaje predeterminado.

### `@IsTimeZone(message?: string)`

Valida que el campo decorado sea un identificador de zona horaria IANA válido (por ejemplo, `Asia/Seoul`, `America/New_York`, `UTC`). Usa la API integrada `Intl` para la validación; no requiere dependencias externas.

- **`message`** (opcional): El mensaje de error que se mostrará cuando falle la validación. Si se omite, se usará un mensaje predeterminado.

### `@IsHexColor(message?: string)`

Valida que el campo decorado sea un código de color hexadecimal válido. Soporta los formatos `#RGB`, `#RGBA`, `#RRGGBB` y `#RRGGBBAA` (sin distinguir mayúsculas/minúsculas). El prefijo `#` es obligatorio.

- **`message`** (opcional): El mensaje de error que se mostrará cuando falle la validación. Si se omite, se usará un mensaje predeterminado.

### `@IsHexadecimal(message?: string)`

Valida que el campo decorado sea un número hexadecimal. El valor debe contener solo caracteres `0-9` y `a-f` (sin distinguir mayúsculas/minúsculas). También se permite el prefijo `0x`.

- **`message`** (opcional): El mensaje de error que se mostrará cuando falle la validación. Si se omite, se usará un mensaje predeterminado.

### `@IsHash(algorithm: HashAlgorithm, message?: string)`

Valida que el campo decorado sea una cadena hash válida para el algoritmo indicado. Algoritmos soportados: `md5`, `sha1`, `sha256`, `sha384`, `sha512`, `crc32`, `crc32b`. El valor debe ser una cadena hexadecimal con la longitud exacta requerida por el algoritmo.

- **`algorithm`**: El algoritmo hash contra el cual validar.
- **`message`** (opcional): El mensaje de error que se mostrará cuando falle la validación. Si se omite, se usará un mensaje predeterminado.

## Validadores de comparación

### `@Equal(value: any)`

Valida que un valor sea estrictamente igual (`===`) al valor especificado. Las fechas y los valores Temporal se comparan por valor, así que dos `Date` del mismo instante son iguales.

- **`value`**: El valor contra el cual comparar.

### `@NotEqual(value: any)`

Valida que un valor no sea estrictamente igual (`!==`) al valor especificado. Las fechas y los valores Temporal se comparan por valor.

- **`value`**: El valor contra el cual comparar.

### `@IsTrue()`

Valida que la propiedad decorada sea `true`.

### `@IsFalse()`

Valida que la propiedad decorada sea `false`.

### `@OneOf(values: any[])`

Valida que el valor de entrada sea uno de los valores especificados. Las fechas y los valores Temporal coinciden con una opción que contenga el mismo valor.

- **`values`**: El array de valores permitidos.

### `@Validate(validateFn: (value: unknown) => boolean, message?: string)`

Valida un valor usando una función de validación personalizada.
Este decorador proporciona flexibilidad para implementar lógica de validación más allá de los validadores integrados.

- **`validateFn`**: Una función que recibe el valor del campo y devuelve `true` si es válido o `false` en caso contrario.
- **`message`** (opcional): El mensaje de error que se mostrará cuando falle la validación. Si se omite, se usará un mensaje predeterminado.

## Validadores de fechas

Estos validadores aceptan un `Date` y, en Node.js 26 o superior, también los tipos integrados de `Temporal`. Consulta [Temporal](../advanced/temporal.md) para ver los tipos Temporal, los formatos de entrada y los requisitos de entorno.

### `@MinDate(min: Date | Temporal | (() => Date | Temporal), message?: string)`

Valida que el campo decorado sea igual o posterior al mínimo indicado. Acepta un valor fijo o una función que devuelve uno para comparación dinámica.

- **`min`**: El valor mínimo permitido: un `Date` para un campo `Date`, o un valor Temporal del tipo del campo, como un `Temporal.PlainDate` para un campo `Temporal.PlainDate`.
- **`message`** (opcional): El mensaje de error que se mostrará cuando falle la validación. Si se omite, se usará un mensaje predeterminado como `startsAt must be on or after 09:00:00`.

Un límite fijo que nunca puede compararse con el campo, como una cadena de fecha o un `Invalid Date` en un campo `Date`, o un `PlainDateTime` en un campo `PlainDate`, lanza un `CargoSchemaError` al llamar a `bindingCargo()`.

### `@MaxDate(max: Date | Temporal | (() => Date | Temporal), message?: string)`

Valida que el campo decorado sea igual o anterior al máximo indicado. Acepta un valor fijo o una función que devuelve uno para comparación dinámica.

- **`max`**: El valor máximo permitido, del mismo tipo que en `@MinDate`.
- **`message`** (opcional): El mensaje de error que se mostrará cuando falle la validación. Si se omite, se usará un mensaje predeterminado como `startsAt must be on or before 18:00:00`.

### `@MinDuration(min: Temporal.Duration | string, message?: string)`

Valida que un campo `Temporal.Duration` sea como mínimo el valor indicado. Requiere Node.js 26 o superior.

- **`min`**: El mínimo como `Temporal.Duration` o como cadena de duración ISO 8601, como `'PT5M'`. No se permiten años, meses ni semanas, ya que su duración varía; usa `'P30D'` en lugar de `'P1M'`.
- **`message`** (opcional): El mensaje de error que se mostrará cuando el valor esté por debajo del mínimo. Si se omite, se usará un mensaje predeterminado como `length must be at least PT5M`.

Un valor dado en años, meses o semanas falla con `<field> must be given in days or smaller units, such as P7D, not in years, months or weeks`.

### `@MaxDuration(max: Temporal.Duration | string, message?: string)`

Valida que un campo `Temporal.Duration` sea como máximo el valor indicado. Requiere Node.js 26 o superior.

- **`max`**: El máximo, en la misma forma que en `@MinDuration`.
- **`message`** (opcional): El mensaje de error que se mostrará cuando el valor esté por encima del máximo. Si se omite, se usará un mensaje predeterminado como `length must be at most PT2H`.

Las duraciones pueden ser negativas, así que un campo con solo `@MaxDuration` acepta `-PT1H`. Añade `@MinDuration('PT0S')` para rechazar los valores negativos.

## Validadores de arrays

### `@ListContains(values: any[], comparator?: (expected, actual) => boolean, message?: string)`

Valida que el array contenga todos los valores especificados. Soporta valores primitivos, objetos, `Date` y tipos mixtos.

- **`values`**: Los valores que deben estar presentes en el array.
- **`comparator`** (opcional): Una función de comparación personalizada `(expected, actual) => boolean`. Cuando se proporciona, todas las comparaciones se delegan a esta función, incluidas las de primitivos.
- **`message`** (opcional): El mensaje de error que se mostrará cuando falle la validación. Si se omite, se usará un mensaje predeterminado.

> **Advertencia**: La comparación de objetos usa igualdad profunda de forma predeterminada. El rendimiento puede degradarse cuando `values` contiene muchos objetos o estructuras profundamente anidadas. Considera usar un `comparator` para una comparación más eficiente o flexible.

### `@ListNotContains(values: any[], comparator?: (expected, actual) => boolean, message?: string)`

Valida que el array NO contenga ninguno de los valores especificados. Soporta valores primitivos, objetos, `Date` y tipos mixtos.

- **`values`**: Los valores que NO deben estar presentes en el array.
- **`comparator`** (opcional): Una función de comparación personalizada `(expected, actual) => boolean`. Cuando se proporciona, todas las comparaciones se delegan a esta función, incluidas las de primitivos.
- **`message`** (opcional): El mensaje de error que se mostrará cuando falle la validación. Si se omite, se usará un mensaje predeterminado.

> **Advertencia**: La comparación de objetos usa igualdad profunda de forma predeterminada. El rendimiento puede degradarse cuando `values` contiene muchos objetos o estructuras profundamente anidadas. Considera usar un `comparator` para una comparación más eficiente o flexible.

### `@ListMaxSize(max: number, message?: string)`

Valida que el array no contenga más del número especificado de elementos.

- **`max`**: El número máximo de elementos permitidos en el array.
- **`message`** (opcional): El mensaje de error que se mostrará cuando falle la validación. Si se omite, se usará un mensaje predeterminado.

### `@ListMinSize(min: number, message?: string)`

Valida que el array contenga al menos el número especificado de elementos.

- **`min`**: El número mínimo de elementos permitidos en el array.
- **`message`** (opcional): El mensaje de error que se mostrará cuando falle la validación. Si se omite, se usará un mensaje predeterminado.

### `@Each(...args: (Validator | Function)[])`

Valida cada elemento individual dentro de un array. Puede aceptar otros decoradores de validación o funciones de validación personalizadas.

- `args`: Un decorador de validación (por ejemplo, `@Min(5)`) o una función personalizada `(value: any) => boolean`.

`@Each` solo envuelve decoradores de validación. Pasar un decorador de origen, de ayuda de tipo, de valor faltante, de transformación o entre campos se rechaza al registrar la ruta: `@Each(Enum(UserRole))`, por ejemplo, falla con `@Each cannot wrap type-helper decorator(s): @Enum`.

## Validadores entre campos

Los validadores entre campos se ejecutan una vez vinculados todos los campos del objeto, así que el campo referenciado puede declararse en cualquier parte de la clase, incluido un campo `@Virtual`. Un array vacío cuenta como sin valor.

### `@With(fieldName: string, message?: string)`

Valida que, si el campo decorado tiene un valor, el campo de destino especificado (`fieldName`) también deba tener un valor, estableciendo una dependencia obligatoria entre ambos campos.

- **`fieldName`**: El nombre del campo de destino que también debe tener un valor si el campo decorado tiene un valor.
- **`message`** (opcional): El mensaje de error que se mostrará cuando falle la validación. Si se omite, se usará un mensaje predeterminado.

### `@Without(fieldName: string, message?: string)`

Valida que, si la propiedad decorada tiene un valor, la propiedad de destino especificada NO deba tener un valor, estableciendo una relación mutuamente excluyente entre ambas propiedades.

- **`fieldName`**: El nombre de la propiedad de destino que debe estar vacía si el campo decorado tiene un valor.
- **`message`** (opcional): El mensaje de error que se mostrará cuando falle la validación. Si se omite, se usará un mensaje predeterminado.

## Ejemplo de uso

Este es un ejemplo completo de cómo usar decoradores de validación dentro de una aplicación Express.

```typescript
import express, { Request, Response, NextFunction } from 'express'
import { bindingCargo, getCargo, Body, Min, Max, Suffix, CargoValidationError } from 'express-cargo'

// 1. Define una clase con reglas de fuente y validación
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

// 2. Aplica el middleware bindingCargo a una ruta
app.post('/assets', bindingCargo(CreateAssetRequest), (req: Request, res: Response) => {
    // 3. Si la validación es correcta, accede a los datos con getCargo
    const assetData = getCargo<CreateAssetRequest>(req)
    res.json({
        message: 'Recurso creado correctamente!',
        data: assetData,
    })
})

// 4. Añade un middleware de manejo de errores para capturar errores de validación
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof CargoValidationError) {
        res.status(400).json({
            message: 'La validación falló',
            errors: err.errors.map(e => e.message),
        })
    } else {
        next(err)
    }
})

/*
Para probar este endpoint, envía una solicitud POST a /assets.

Ejemplo de cuerpo de solicitud VÁLIDO:
{
    "name": "My-Asset",
    "type": "icon.png",
    "quantity": 10
}

Ejemplo de cuerpo de solicitud INVÁLIDO:
{
    "name": "My-Asset",
    "type": "icon.jpg", // Falla por @Suffix('.png')
    "quantity": 101     // Falla por @Max(100)
}
*/
```

Los fallos de validación se lanzan como `CargoValidationError`, tal como muestra el paso 4 del ejemplo. Consulta [Manejo de errores](../examples/validation-errors.md) para ver los tipos de error, la vía recomendada con `setCargoErrorHandler` y ejemplos de respuesta.
