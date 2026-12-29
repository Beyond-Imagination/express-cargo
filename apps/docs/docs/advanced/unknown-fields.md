# Rejecting Unknown Fields

By default, a request field that the class does not declare is ignored. If a client sends `emial` instead of `email` and `email` is optional, the request succeeds and the typo goes unnoticed. Set `unknownFields: 'reject'` on a route to report such fields as errors.

## Usage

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

Sending `{ "emial": "a@b.com" }` now fails with a `CargoValidationError` whose `errors` are:

```json
[{ "name": "CargoFieldError", "field": "emial", "message": "emial is not allowed" }]
```

## What Is Checked

- **`req.body`**, **`req.query`** and **uploaded files**. Route params, headers and the session are not checked.
- **Nested objects and arrays.** The error `field` carries the full path, such as `items[1].nmae`.
- The **source key**, not the property name: `@Body('user_email') email` accepts only `user_email`.

## Notes

- Input for a `@Virtual` field is rejected, because its value is computed.
- A key read only inside a `@Request` function, such as `req.body.token`, counts as unknown. Declare it with a source decorator too.
- The `discriminator` property of `@Type` is always accepted. A property read only by a `@Type` resolver function must be declared in the returned class.
- If a route binds more than one class, each class that uses this option must declare every field of the request.
