# Rechazar campos desconocidos

De forma predeterminada, se ignora todo campo de la solicitud que la clase no declara. Si un cliente envía `emial` en lugar del campo opcional `email`, la solicitud tiene éxito y el error tipográfico pasa inadvertido. Configura `unknownFields: 'reject'` en una ruta para notificar esos campos como errores.

## Uso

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

Ahora, enviar `{ "emial": "a@b.com" }` falla con un `CargoValidationError` cuyos `errors` son:

```json
[{ "name": "CargoFieldError", "field": "emial", "message": "emial is not allowed" }]
```

## Qué se comprueba

- **`req.body`**, **`req.query`** y los **archivos subidos**. No se comprueban los parámetros de ruta, los encabezados ni la sesión.
- **Objetos anidados y arrays.** El `field` del error contiene la ruta completa, como `items[1].nmae`.
- La **clave de origen**, no el nombre de la propiedad: `@Body('user_email') email` solo acepta `user_email`.

## Notas

- Se rechaza la entrada para un campo `@Virtual`, porque su valor se calcula.
- Una clave que solo se lee dentro de una función `@Request`, como `req.body.token`, se considera desconocida. Declárala también con un decorador de origen.
- La propiedad `discriminator` de `@Type` siempre se acepta. Una propiedad que solo lee una función de resolución de `@Type` debe declararse en la clase devuelta.
- Si una ruta enlaza más de una clase, cada clase que use esta opción debe declarar todos los campos de la solicitud.
