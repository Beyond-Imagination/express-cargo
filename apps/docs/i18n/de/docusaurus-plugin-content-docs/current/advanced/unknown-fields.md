# Unbekannte Felder ablehnen

Standardmäßig wird ein Anfragefeld ignoriert, das die Klasse nicht deklariert. Sendet ein Client `emial` statt des optionalen Felds `email`, ist die Anfrage erfolgreich und der Tippfehler bleibt unbemerkt. Mit `unknownFields: 'reject'` auf einer Route werden solche Felder als Fehler gemeldet.

## Verwendung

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

`{ "emial": "a@b.com" }` schlägt nun mit einem `CargoValidationError` fehl, dessen `errors` so aussehen:

```json
[{ "name": "CargoFieldError", "field": "emial", "message": "emial is not allowed" }]
```

## Was geprüft wird

- **`req.body`**, **`req.query`** und **hochgeladene Dateien**. Routenparameter, Header und die Session werden nicht geprüft.
- **Verschachtelte Objekte und Arrays.** Das `field` des Fehlers enthält den vollständigen Pfad, etwa `items[1].nmae`.
- Der **Quellschlüssel**, nicht der Eigenschaftsname: `@Body('user_email') email` akzeptiert nur `user_email`.

## Hinweise

- Eingaben für ein `@Virtual`-Feld werden abgelehnt, da sein Wert berechnet wird.
- Ein Schlüssel, der nur in einer `@Request`-Funktion gelesen wird, etwa `req.body.token`, gilt als unbekannt. Deklariere ihn zusätzlich mit einem Quell-Decorator.
- Die `discriminator`-Eigenschaft von `@Type` wird immer akzeptiert. Eine Eigenschaft, die nur eine `@Type`-Resolver-Funktion liest, muss in der zurückgegebenen Klasse deklariert sein.
- Bindet eine Route mehrere Klassen, muss jede Klasse mit dieser Option alle Felder der Anfrage deklarieren.
