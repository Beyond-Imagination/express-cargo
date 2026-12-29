# Rejeter les champs inconnus

Par défaut, un champ de requête que la classe ne déclare pas est ignoré. Si un client envoie `emial` au lieu du champ facultatif `email`, la requête réussit et la faute de frappe passe inaperçue. Définissez `unknownFields: 'reject'` sur une route pour signaler ces champs comme des erreurs.

## Utilisation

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

Envoyer `{ "emial": "a@b.com" }` échoue désormais avec une `CargoValidationError` dont les `errors` sont :

```json
[{ "name": "CargoFieldError", "field": "emial", "message": "emial is not allowed" }]
```

## Ce qui est vérifié

- **`req.body`**, **`req.query`** et les **fichiers téléversés**. Les paramètres de route, les en-têtes et la session ne sont pas vérifiés.
- **Les objets imbriqués et les tableaux.** Le `field` de l'erreur contient le chemin complet, par exemple `items[1].nmae`.
- La **clé source**, et non le nom de la propriété : `@Body('user_email') email` n'accepte que `user_email`.

## Remarques

- Une entrée destinée à un champ `@Virtual` est rejetée, car sa valeur est calculée.
- Une clé lue uniquement dans une fonction `@Request`, comme `req.body.token`, est considérée comme inconnue. Déclarez-la aussi avec un décorateur de source.
- La propriété `discriminator` de `@Type` est toujours acceptée. Une propriété lue uniquement par une fonction de résolution `@Type` doit être déclarée dans la classe renvoyée.
- Si une route lie plusieurs classes, chaque classe qui utilise cette option doit déclarer tous les champs de la requête.
