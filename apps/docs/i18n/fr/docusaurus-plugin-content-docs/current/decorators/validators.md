# Décorateurs de validation

Express-Cargo utilise des décorateurs pour valider les données de requête entrantes qui sont liées à une classe.

La validation n'est pas effectuée par une fonction `validate` autonome. Au lieu de cela, elle est intégrée dans le middleware `bindingCargo`, qui valide automatiquement les données pendant le cycle de vie de la requête.

`@Enum` vérifie lui aussi la valeur de son champ, mais il appartient à la catégorie des aides au typage et non aux validateurs ci-dessous. Il est documenté dans [Décorateurs d'aide au typage](./type-helpers.md), et la différence compte dès que vous utilisez `@Each`.

## Validateurs numériques

### `@Min(value: number)`

Valide qu'un nombre est supérieur ou égal à la valeur minimale spécifiée.

- **`value`** : La valeur minimale autorisée.

### `@Max(value: number)`

Valide qu'un nombre est inférieur ou égal à la valeur maximale spécifiée.

- **`value`** : La valeur maximale autorisée.

### `@Range(min: number, max: number)`

Valide qu'un nombre est dans la plage spécifiée, inclusivement des valeurs minimale et maximale.

- **`min`** : La valeur minimale autorisée.
- **`max`** : La valeur maximale autorisée.

## Validateurs de chaînes

### `@Contains(seed: string)`

Valide qu'une chaîne contient la sous-chaîne spécifiée.

- **`seed`** : La sous-chaîne qui doit être présente dans la chaîne.
- **`message`** (optionnel) : Le message d'erreur à afficher en cas d'échec de la validation. Si omis, un message par défaut sera utilisé.

### `@Prefix(value: string)`

Valide qu'une chaîne commence par le préfixe spécifié.

- **`value`** : Le texte de début requis.

### `@Suffix(value: string)`

Valide qu'une chaîne se termine par le suffixe spécifié.

- **`value`** : Le texte de fin requis.

### `@Length(value: number)`

Valide que la longueur de la chaîne décorée est exactement la valeur spécifiée.

- **`value`** : La longueur exacte requise en caractères

### `@MaxLength(value: number)`

Valide que la longueur de la chaîne décorée ne dépasse pas le maximum spécifié.

- **`value`** : La longueur maximale autorisée en caractères.

### `@MinLength(value: number)`

Valide que la longueur de la chaîne décorée est au moins le minimum spécifié.

- **`value`** : La longueur minimale autorisée en caractères.

### `@Regexp(pattern: RegExp, message?: string)`

Valide que le champ décoré correspond au modèle d'expression régulière spécifié.
Ce décorateur est utile pour appliquer des règles de format telles que les e-mails, les numéros de téléphone, etc.

- **`pattern`** : Un objet RegExp utilisé pour tester la valeur du champ. La valeur est valide si elle correspond au modèle.
- **`message`** (optionnel) : Le message d'erreur à afficher lorsque la validation échoue. S'il est omis, un message par défaut sera utilisé.

### `@Email()`

Valide que la propriété décorée est une adresse e-mail valide.

### `@Alpha(message?: string)`

Valide que le champ décoré contient uniquement des caractères alphabétiques (lettres anglaises majuscules ou minuscules, A–Z / a–z).

- **`message`** (optionnel) : Le message d'erreur à afficher lorsque la validation échoue. S'il est omis, un message par défaut sera utilisé.

### `@Uuid(version?: 'v1' | 'v3' | 'v4' | 'v5', message?: string)`

Valide que le champ décoré est une chaîne UUID valide, éventuellement limitée à une version spécifique (v1, v3, v4 ou v5).

- **`version`** (optionnel) : La version UUID spécifique à valider. S'il est omis, il valide contre v1, v3, v4 ou v5.
- **`message`** (optionnel) : Le message d'erreur à afficher lorsque la validation échoue. S'il est omis, un message par défaut sera utilisé.

### `@Alphanumeric(message?: string)`

Valide que le champ décoré contient uniquement des caractères alphanumériques (lettres anglaises et chiffres, A–Z, a–z, 0–9).

- **`message`** (optionnel) : Le message d'erreur à afficher lorsque la validation échoue. S'il est omis, un message par défaut sera utilisé.

### `@IsUppercase(message?: string)`

Valide que le champ décoré contient uniquement des caractères en majuscules.

- **`message`** (optionnel) : Le message d'erreur à afficher lorsque la validation échoue. S'il est omis, un message par défaut sera utilisé.

### `@IsLowercase(message?: string)`

Valide que le champ décoré contient uniquement des caractères en minuscules.

- **`message`** (optionnel) : Le message d'erreur à afficher lorsque la validation échoue. S'il est omis, un message par défaut sera utilisé.

### `@IsJwt(message?: string)`

Valide que le champ décoré suit le format JWT (`header.payload.signature`). Chaque partie doit être composée de caractères Base64URL (A-Z, a-z, 0-9, `-`, `_`). Ce décorateur vérifie uniquement le format — il ne valide pas la signature ni la validité du token.

- **`message`** (optionnel) : Le message d'erreur à afficher lorsque la validation échoue. S'il est omis, un message par défaut sera utilisé.

### `@IsUrl(options?: IsUrlOptions, message?: string)`

Valide que le champ décoré est une URL valide. Par défaut, les protocoles `http`, `https` et `ftp` sont autorisés.

- **`options`** (optionnel) :
  - **`protocols`** : Un tableau des protocoles autorisés. Par défaut : `['http', 'https', 'ftp']`.
- **`message`** (optionnel) : Le message d'erreur à afficher lorsque la validation échoue. S'il est omis, un message par défaut sera utilisé.

### `@IsPhoneNumber(region?: CountryCode, message?: string)`

Valide que le champ décoré est un numéro de téléphone valide. Utilise [libphonenumber-js](https://github.com/catamphetamine/libphonenumber-js) pour une validation précise dans tous les pays.

Avec un code région, les formats locaux sans indicatif pays sont acceptés. Sans région, le numéro doit inclure un indicatif pays (ex. : `+82`). Les numéros commençant par `+` sont validés selon leur propre indicatif pays, indépendamment du paramètre region.

- **`region`** (optionnel) : Code région ISO 3166-1 alpha-2 (ex. : `'KR'`, `'US'`). S'il est omis, le format international est requis.
- **`message`** (optionnel) : Le message d'erreur à afficher lorsque la validation échoue. S'il est omis, un message par défaut sera utilisé.

### `@IsTimeZone(message?: string)`

Valide que le champ décoré est un identifiant de fuseau horaire IANA valide (ex. : `Asia/Seoul`, `America/New_York`, `UTC`). Utilise l'API `Intl` intégrée — aucune dépendance externe requise.

- **`message`** (optionnel) : Le message d'erreur à afficher lorsque la validation échoue. S'il est omis, un message par défaut sera utilisé.

### `@IsHexColor(message?: string)`

Valide que le champ décoré est un code couleur hexadécimal valide. Prend en charge les formats `#RGB`, `#RGBA`, `#RRGGBB` et `#RRGGBBAA` (insensible à la casse). Le préfixe `#` est obligatoire.

- **`message`** (optionnel) : Le message d'erreur à afficher lorsque la validation échoue. S'il est omis, un message par défaut sera utilisé.

### `@IsHexadecimal(message?: string)`

Valide que le champ décoré est un nombre hexadécimal. Seuls les caractères `0-9` et `a-f` (insensible à la casse) sont autorisés. Le préfixe `0x` est également autorisé.

- **`message`** (optionnel) : Le message d'erreur à afficher lorsque la validation échoue. S'il est omis, un message par défaut sera utilisé.

### `@IsHash(algorithm: HashAlgorithm, message?: string)`

Valide que le champ décoré est une chaîne de hachage valide pour l'algorithme donné. Algorithmes pris en charge : `md5`, `sha1`, `sha256`, `sha384`, `sha512`, `crc32`, `crc32b`. La valeur doit être une chaîne hexadécimale avec la longueur exacte requise par l'algorithme.

- **`algorithm`** : L'algorithme de hachage contre lequel valider.
- **`message`** (optionnel) : Le message d'erreur à afficher lorsque la validation échoue. S'il est omis, un message par défaut sera utilisé.

## Validateurs de comparaison

### `@Equal(value: any)`

Valide qu'une valeur est strictement égale (`===`) à la valeur spécifiée. Les dates et les valeurs Temporal sont comparées par valeur : deux `Date` représentant le même instant sont donc égales.

- **`value`** : La valeur à comparer.

### `@NotEqual(value: any)`

Valide qu'une valeur n'est strictement pas égale (`!==`) à la valeur spécifiée. Les dates et les valeurs Temporal sont comparées par valeur.

- **`value`** : La valeur à comparer.

### `@IsTrue()`

Valide que la propriété décorée est vraie.

### `@IsFalse()`

Valide que la propriété décorée est fausse.

### `@OneOf(values: any[])`

Valide que la valeur d'entrée est l'une des valeurs spécifiées. Les dates et les valeurs Temporal correspondent à une option contenant la même valeur.

- **`values`** : Le tableau des valeurs autorisées.

### `@Validate(validateFn: (value: unknown) => boolean, message?: string)`

Valide une valeur en utilisant une fonction de validation personnalisée.
Ce décorateur offre la flexibilité d'implémenter une logique de validation au-delà des validateurs intégrés.

- **`validateFn`** : Une fonction qui reçoit la valeur du champ et retourne true si valide, false sinon.
- **`message`** (optionnel) : Le message d'erreur à afficher lorsque la validation échoue. S'il est omis, un message par défaut sera utilisé.

## Validateurs de dates

Ces validateurs acceptent un `Date` et, sur Node.js 26 ou supérieur, les types `Temporal` intégrés. Consultez [Temporal](../advanced/temporal.md) pour les types Temporal, les formats d'entrée et les prérequis d'exécution.

### `@MinDate(min: Date | Temporal | (() => Date | Temporal), message?: string)`

Valide que le champ décoré est égal ou postérieur au minimum donné. Accepte une valeur fixe ou une fonction qui en retourne une pour une comparaison dynamique.

- **`min`** : La valeur minimale autorisée : un `Date` pour un champ `Date`, ou une valeur Temporal du type du champ, comme un `Temporal.PlainDate` pour un champ `Temporal.PlainDate`.
- **`message`** (optionnel) : Le message d'erreur à afficher lorsque la validation échoue. S'il est omis, un message par défaut tel que `startsAt must be on or after 09:00:00` est utilisé.

Une borne fixe qui ne pourra jamais être comparée au champ, comme une chaîne de date ou un `Invalid Date` sur un champ `Date`, ou un `PlainDateTime` sur un champ `PlainDate`, lève une `CargoSchemaError` lors de l'appel de `bindingCargo()`.

### `@MaxDate(max: Date | Temporal | (() => Date | Temporal), message?: string)`

Valide que le champ décoré est égal ou antérieur au maximum donné. Accepte une valeur fixe ou une fonction qui en retourne une pour une comparaison dynamique.

- **`max`** : La valeur maximale autorisée, de la même nature que pour `@MinDate`.
- **`message`** (optionnel) : Le message d'erreur à afficher lorsque la validation échoue. S'il est omis, un message par défaut tel que `startsAt must be on or before 18:00:00` est utilisé.

### `@MinDuration(min: Temporal.Duration | string, message?: string)`

Valide qu'un champ `Temporal.Duration` est au moins égal au minimum donné. Nécessite Node.js 26 ou supérieur.

- **`min`** : Le minimum sous la forme d'un `Temporal.Duration` ou d'une chaîne de durée ISO 8601 telle que `'PT5M'`. Les années, les mois et les semaines ne sont pas autorisés, car leur longueur varie ; utilisez `'P30D'` au lieu de `'P1M'`.
- **`message`** (optionnel) : Le message d'erreur à afficher lorsque la valeur est inférieure au minimum. S'il est omis, un message par défaut tel que `length must be at least PT5M` est utilisé.

Une valeur exprimée en années, en mois ou en semaines échoue avec `<field> must be given in days or smaller units, such as P7D, not in years, months or weeks`.

### `@MaxDuration(max: Temporal.Duration | string, message?: string)`

Valide qu'un champ `Temporal.Duration` est au plus égal au maximum donné. Nécessite Node.js 26 ou supérieur.

- **`max`** : Le maximum, sous la même forme que pour `@MinDuration`.
- **`message`** (optionnel) : Le message d'erreur à afficher lorsque la valeur est supérieure au maximum. S'il est omis, un message par défaut tel que `length must be at most PT2H` est utilisé.

Les durées peuvent être négatives : un champ avec seulement `@MaxDuration` accepte donc `-PT1H`. Ajoutez `@MinDuration('PT0S')` pour rejeter les valeurs négatives.

## Validateurs de tableaux

### `@ListContains(values: any[], comparator?: (expected, actual) => boolean, message?: string)`

Valide que le tableau contient toutes les valeurs spécifiées. Prend en charge les valeurs primitives, les objets, les Date et les types mixtes.

- **`values`**: Les valeurs qui doivent être présentes dans le tableau.
- **`comparator`** (optionnel): Une fonction de comparaison personnalisée `(expected, actual) => boolean`. Lorsqu'elle est fournie, toutes les comparaisons lui sont déléguées, y compris les primitives.
- **`message`** (optionnel): Le message d'erreur à afficher en cas d'échec de la validation. S'il est omis, un message par défaut sera utilisé.

> **Avertissement**: La comparaison d'objets utilise l'égalité profonde par défaut. Les performances peuvent se dégrader lorsque `values` contient de nombreux objets ou des structures profondément imbriquées. Envisagez d'utiliser un `comparator` pour une comparaison plus efficace ou flexible.

### `@ListNotContains(values: any[], comparator?: (expected, actual) => boolean, message?: string)`

Valide que le tableau ne contient AUCUNE des valeurs spécifiées. Prend en charge les valeurs primitives, les objets, les Date et les types mixtes.

- **`values`**: Les valeurs qui ne doivent PAS être présentes dans le tableau.
- **`comparator`** (optionnel): Une fonction de comparaison personnalisée `(expected, actual) => boolean`. Lorsqu'elle est fournie, toutes les comparaisons lui sont déléguées, y compris les primitives.
- **`message`** (optionnel): Le message d'erreur à afficher en cas d'échec de la validation. S'il est omis, un message par défaut sera utilisé.

> **Avertissement**: La comparaison d'objets utilise l'égalité profonde par défaut. Les performances peuvent se dégrader lorsque `values` contient de nombreux objets ou des structures profondément imbriquées. Envisagez d'utiliser un `comparator` pour une comparaison plus efficace ou flexible.

### `@ListMaxSize(max: number, message?: string)`

Valide que le tableau ne contient pas plus que le nombre d'éléments spécifié.

- **`max`**: Le nombre maximum d'éléments autorisés dans le tableau.
- **`message`** (optionnel) : Le message d'erreur à afficher en cas d'échec de la validation. S'il est omis, un message par défaut sera utilisé.

### `@ListMinSize(min: number, message?: string)`

Vérifie que le tableau contient au moins le nombre d'éléments spécifié.

- **`min`**: Le nombre minimum d'éléments autorisés dans le tableau.
- **`message`** (facultatif): Le message d'erreur à afficher en cas d'échec de la validation. Si omis, un message par défaut sera utilisé.

### `@Each(...args: (Validator | Function)[])`

Valide chaque élément individuel dans un tableau. Il peut accepter d'autres décorateurs de validation ou des fonctions de validation personnalisées.

- `args` : Un décorateur de validation (par exemple, @Min(5)) ou une fonction personnalisée (value: any) => boolean.

`@Each` n'encapsule que des décorateurs de validation. Passer un décorateur de source, d'aide au typage, de valeur manquante, de transformation ou inter-champs est rejeté lors de l'enregistrement de la route : `@Each(Enum(UserRole))`, par exemple, échoue avec `@Each cannot wrap type-helper decorator(s): @Enum`.

## Validateurs inter-champs

Les validateurs inter-champs s'exécutent une fois tous les champs de l'objet liés : le champ référencé peut donc être déclaré n'importe où dans la classe, y compris un champ `@Virtual`. Un tableau vide compte comme une absence de valeur.

### `@With(fieldName: string, message?: string)`

Valide que si le champ décoré a une valeur, le champ cible spécifié (fieldName) doit également avoir une valeur, établissant une dépendance obligatoire entre les deux champs.

- **`fieldName`** : Le nom du champ cible qui doit également avoir une valeur si le champ décoré a une valeur.
- **`message`** (optionnel) : Le message d'erreur à afficher lorsque la validation échoue. S'il est omis, un message par défaut sera utilisé.

### `@Without(fieldName: string, message?: string)`

Valide que si la propriété décorée a une valeur, la propriété cible spécifiée ne doit PAS avoir de valeur, établissant une relation mutuellement exclusive entre les deux propriétés.

- **`fieldName`** : Le nom de la propriété cible qui doit être vide si le champ décoré a une valeur.
- **`message`** (optionnel) : Le message d'erreur à afficher lorsque la validation échoue. S'il est omis, un message par défaut sera utilisé.

## Exemple d'utilisation

Voici un exemple complet de l'utilisation des décorateurs de validation dans une application Express.

```typescript
import express, { Request, Response, NextFunction } from 'express'
import { bindingCargo, getCargo, Body, Min, Max, Suffix, CargoValidationError } from 'express-cargo'

// 1. Définir une classe avec les règles de source et de validation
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

// 2. Appliquer le middleware bindingCargo à une route
app.post('/assets', bindingCargo(CreateAssetRequest), (req: Request, res: Response) => {
    // 3. Si la validation réussit, accéder aux données en utilisant getCargo
    const assetData = getCargo<CreateAssetRequest>(req)
    res.json({
        message: 'Ressource créée avec succès !',
        data: assetData,
    })
})

// 4. Ajouter un middleware de gestion des erreurs pour capturer les erreurs de validation
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof CargoValidationError) {
        res.status(400).json({
            message: 'Échec de la validation',
            errors: err.errors.map(e => e.message),
        })
    } else {
        next(err)
    }
})

/*
Pour tester ce point de terminaison, envoyez une requête POST à /assets.

Exemple de corps de requête VALIDE :
{
    "name": "Mon-Ressource",
    "type": "icone.png",
    "quantity": 10
}

Exemple de corps de requête INVALIDE :
{
    "name": "Mon-Ressource",
    "type": "icone.jpg", // Échoue @Suffix('.png')
    "quantity": 101     // Échoue @Max(100)
}
*/
```

Les échecs de validation sont levés sous la forme d'un `CargoValidationError`, comme le montre l'étape 4 de l'exemple. Voir [Gestion des erreurs](../examples/validation-errors.md) pour les types d'erreur, la voie recommandée via `setCargoErrorHandler` et des exemples de réponses.
