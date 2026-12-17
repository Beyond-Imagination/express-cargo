# Validierungs-Decorators

Express-Cargo verwendet Decorators, um eingehende Anfragedaten zu validieren, die an eine Klasse gebunden sind.

Die Validierung wird nicht durch eine eigenständige `validate`-Funktion durchgeführt. Stattdessen ist sie in die `bindingCargo`-Middleware integriert, die Daten während des Anfragelebenszyklus automatisch validiert.

`@Enum` prüft ebenfalls den Wert seines Feldes, gehört aber zur Kategorie der Typ-Helfer und nicht zu den Validatoren unten. Es ist unter [Typ-Helfer-Decorators](./type-helpers.md) dokumentiert – der Unterschied wird wichtig, sobald Sie zu `@Each` greifen.

## Zahlen-Validatoren

### `@Min(value: number)`

Validiert, dass eine Zahl größer oder gleich dem angegebenen Mindestwert ist.

- **`value`**: Der zulässige Mindestwert.

### `@Max(value: number)`

Validiert, dass eine Zahl kleiner oder gleich dem angegebenen Höchstwert ist.

- **`value`**: Der zulässige Höchstwert.

### `@Range(min: number, max: number)`

Validiert, dass eine Zahl innerhalb des angegebenen Bereichs liegt, einschließlich der Mindest- und Höchstwerte.

- **`min`**: Der zulässige Mindestwert.
- **`max`**: Der zulässige Höchstwert.

## String-Validatoren

### `@Contains(seed: string)`

Validiert, dass ein String den angegebenen Teilstring enthält.

- **`seed`**: Der Teilstring, der im String enthalten sein muss.
- **`message`** (optional): Die Fehlermeldung, die bei fehlgeschlagener Validierung angezeigt wird. Wenn nicht angegeben, wird eine Standardmeldung verwendet.

### `@Prefix(value: string)`

Validiert, dass ein String mit dem angegebenen Präfix beginnt.

- **`value`**: Der erforderliche Anfangstext.

### `@Suffix(value: string)`

Validiert, dass ein String mit dem angegebenen Suffix endet.

- **`value`**: Der erforderliche Endtext.

### `@Length(value: number)`

Validiert, dass die Länge des dekorierten Strings genau dem angegebenen Wert entspricht.

- **`value`**: Die erforderliche genaue Länge in Zeichen.

### `@MaxLength(value: number)`

Validiert, dass die Länge des dekorierten Strings das angegebene Maximum nicht überschreitet.

- **`value`**: Die maximal zulässige Länge in Zeichen.

### `@MinLength(value: number)`

Validiert, dass die Länge des dekorierten Strings mindestens dem angegebenen Minimum entspricht.

- **`value`**: Die minimal zulässige Länge in Zeichen.

### `@Regexp(pattern: RegExp, message?: string)`

Validiert, dass das dekorierte Feld dem angegebenen regulären Ausdrucksmuster entspricht.
Dieser Decorator ist nützlich, um Formatregeln wie E-Mail, Telefonnummern usw. durchzusetzen.

- **`pattern`**: Ein RegExp-Objekt, das zum Testen des Feldwerts verwendet wird. Der Wert ist gültig, wenn er dem Muster entspricht.
- **`message`** (optional): Die Fehlermeldung, die angezeigt wird, wenn die Validierung fehlschlägt. Wenn weggelassen, wird eine Standardmeldung verwendet.

### `@Email()`

Validiert, dass die dekorierte Eigenschaft eine gültige E-Mail-Adresse ist.

### `@Alpha(message?: string)`

Validiert, dass das dekorierte Feld nur alphabetische Zeichen enthält (Groß- oder Kleinbuchstaben, A–Z / a–z).

- **`message`** (optional): Die Fehlermeldung, die angezeigt wird, wenn die Validierung fehlschlägt. Wenn weggelassen, wird eine Standardmeldung verwendet.

### `@Uuid(version?: 'v1' | 'v3' | 'v4' | 'v5', message?: string)`

Validiert, dass das dekorierte Feld ein gültiger UUID-String ist, optional auf eine bestimmte Version beschränkt (v1, v3, v4 oder v5).

- **`version`** (optional): Die spezifische UUID-Version, gegen die validiert werden soll. Wenn weggelassen, wird gegen v1, v3, v4 oder v5 validiert.
- **`message`** (optional): Die Fehlermeldung, die angezeigt wird, wenn die Validierung fehlschlägt. Wenn weggelassen, wird eine Standardmeldung verwendet.

### `@Alphanumeric(message?: string)`

Validiert, dass das dekorierte Feld nur alphanumerische Zeichen enthält (englische Buchstaben und Ziffern, A–Z, a–z, 0–9).

- **`message`** (optional): Die Fehlermeldung, die angezeigt wird, wenn die Validierung fehlschlägt. Wenn weggelassen, wird eine Standardmeldung verwendet.

### `@IsUppercase(message?: string)`

Validiert, dass das dekorierte Feld nur Großbuchstaben enthält.

- **`message`** (optional): Die Fehlermeldung, die angezeigt wird, wenn die Validierung fehlschlägt. Wenn weggelassen, wird eine Standardmeldung verwendet.

### `@IsLowercase(message?: string)`

Validiert, dass das dekorierte Feld nur Kleinbuchstaben enthält.

- **`message`** (optional): Die Fehlermeldung, die angezeigt wird, wenn die Validierung fehlschlägt. Wenn weggelassen, wird eine Standardmeldung verwendet.

### `@IsJwt(message?: string)`

Validiert, dass das dekorierte Feld dem JWT-Format (`header.payload.signature`) entspricht. Jeder Teil muss aus Base64URL-Zeichen (A-Z, a-z, 0-9, `-`, `_`) bestehen. Dieser Dekorator prüft nur das Format — er überprüft nicht die Signatur oder die Token-Gültigkeit.

- **`message`** (optional): Die Fehlermeldung, die angezeigt wird, wenn die Validierung fehlschlägt. Wenn weggelassen, wird eine Standardmeldung verwendet.

### `@IsUrl(options?: IsUrlOptions, message?: string)`

Validiert, dass das dekorierte Feld eine gültige URL ist. Standardmäßig sind die Protokolle `http`, `https` und `ftp` erlaubt.

- **`options`** (optional):
  - **`protocols`**: Ein Array erlaubter Protokolle. Standard: `['http', 'https', 'ftp']`.
- **`message`** (optional): Die Fehlermeldung, die angezeigt wird, wenn die Validierung fehlschlägt. Wenn weggelassen, wird eine Standardmeldung verwendet.

### `@IsPhoneNumber(region?: CountryCode, message?: string)`

Validiert, dass das dekorierte Feld eine gültige Telefonnummer ist. Verwendet [libphonenumber-js](https://github.com/catamphetamine/libphonenumber-js) für eine genaue Validierung aller Länder.

Bei Angabe einer Region werden auch lokale Formate ohne Ländervorwahl akzeptiert. Ohne Region muss die Nummer eine Ländervorwahl enthalten (z. B. `+82`). Nummern mit `+`-Präfix werden anhand des eigenen Ländercodes validiert — der region-Parameter wird ignoriert.

- **`region`** (optional): ISO 3166-1 Alpha-2-Regionscode (z. B. `'KR'`, `'US'`). Wenn weggelassen, wird das internationale Format erwartet.
- **`message`** (optional): Die Fehlermeldung, die angezeigt wird, wenn die Validierung fehlschlägt. Wenn weggelassen, wird eine Standardmeldung verwendet.

### `@IsTimeZone(message?: string)`

Validiert, dass das dekorierte Feld ein gültiger IANA-Zeitzonenbezeichner ist (z. B. `Asia/Seoul`, `America/New_York`, `UTC`). Verwendet die eingebaute `Intl`-API zur Validierung — keine externen Abhängigkeiten erforderlich.

- **`message`** (optional): Die Fehlermeldung, die angezeigt wird, wenn die Validierung fehlschlägt. Wenn weggelassen, wird eine Standardmeldung verwendet.

### `@IsHexColor(message?: string)`

Validiert, dass das dekorierte Feld ein gültiger Hex-Farbcode ist. Unterstützt die Formate `#RGB`, `#RGBA`, `#RRGGBB` und `#RRGGBBAA` (Groß-/Kleinschreibung egal). Das Präfix `#` ist erforderlich.

- **`message`** (optional): Die Fehlermeldung, die angezeigt wird, wenn die Validierung fehlschlägt. Wenn weggelassen, wird eine Standardmeldung verwendet.

### `@IsHexadecimal(message?: string)`

Validiert, dass das dekorierte Feld eine hexadezimale Zahl ist. Nur die Zeichen `0-9` und `a-f` (Groß-/Kleinschreibung egal) sind erlaubt. Das Präfix `0x` ist ebenfalls erlaubt.

- **`message`** (optional): Die Fehlermeldung, die angezeigt wird, wenn die Validierung fehlschlägt. Wenn weggelassen, wird eine Standardmeldung verwendet.

### `@IsHash(algorithm: HashAlgorithm, message?: string)`

Validiert, dass das dekorierte Feld ein gültiger Hash-String für den angegebenen Algorithmus ist. Unterstützte Algorithmen: `md5`, `sha1`, `sha256`, `sha384`, `sha512`, `crc32`, `crc32b`. Der Wert muss ein hexadezimaler String mit der exakten Länge sein, die der Algorithmus erfordert.

- **`algorithm`**: Der Hash-Algorithmus, gegen den validiert werden soll.
- **`message`** (optional): Die Fehlermeldung, die angezeigt wird, wenn die Validierung fehlschlägt. Wenn weggelassen, wird eine Standardmeldung verwendet.

## Vergleichs-Validatoren

### `@Equal(value: any)`

Validiert, dass ein Wert strikt gleich (`===`) dem angegebenen Wert ist. Datums- und Temporal-Werte werden nach Wert verglichen, sodass zwei `Date`-Werte für denselben Zeitpunkt gleich sind.

- **`value`**: Der Wert, mit dem verglichen werden soll.

### `@NotEqual(value: any)`

Validiert, dass ein Wert strikt ungleich (`!==`) dem angegebenen Wert ist. Datums- und Temporal-Werte werden nach Wert verglichen.

- **`value`**: Der Wert, mit dem verglichen werden soll.

### `@IsTrue()`

Validiert, dass die dekorierte Eigenschaft wahr (true) ist.

### `@IsFalse()`

Validiert, dass die dekorierte Eigenschaft falsch (false) ist.

### `@OneOf(values: any[])`

Validiert, dass der Eingabewert einer der angegebenen Werte ist. Datums- und Temporal-Werte stimmen mit einer Option überein, die denselben Wert enthält.

- **`values`**: Das Array der zulässigen Werte.

### `@Validate(validateFn: (value: unknown) => boolean, message?: string)`

Validiert einen Wert mithilfe einer benutzerdefinierten Validierungsfunktion.
Dieser Decorator bietet Flexibilität, um Validierungslogik über die integrierten hinaus zu implementieren.

- **`validateFn`**: Eine Funktion, die den Feldwert empfängt und true zurückgibt, wenn er gültig ist, andernfalls false.
- **`message`** (optional): Die Fehlermeldung, die angezeigt wird, wenn die Validierung fehlschlägt. Wenn weggelassen, wird eine Standardmeldung verwendet.

## Datums-Validatoren

Diese Validatoren akzeptieren ein `Date` und ab Node.js 26 auch die integrierten `Temporal`-Typen. Die Temporal-Typen, Eingabeformate und Voraussetzungen der Laufzeitumgebung finden Sie unter [Temporal](../advanced/temporal.md).

### `@MinDate(min: Date | Temporal | (() => Date | Temporal), message?: string)`

Validiert, dass das dekorierte Feld gleich oder nach dem angegebenen Minimum liegt. Akzeptiert einen festen Wert oder eine Funktion, die einen Wert für den dynamischen Vergleich zurückgibt.

- **`min`**: Der minimal erlaubte Wert: ein `Date` bei einem `Date`-Feld oder ein Temporal-Wert vom Typ des Feldes, zum Beispiel ein `Temporal.PlainDate` bei einem `Temporal.PlainDate`-Feld.
- **`message`** (optional): Die Fehlermeldung, die angezeigt wird, wenn die Validierung fehlschlägt. Wenn weggelassen, wird eine Standardmeldung wie `startsAt must be on or after 09:00:00` verwendet.

Eine feste Grenze, die nie mit dem Feld verglichen werden kann, zum Beispiel ein Datums-String oder ein `Invalid Date` bei einem `Date`-Feld oder eine `PlainDateTime` bei einem `PlainDate`-Feld, löst beim Aufruf von `bindingCargo()` einen `CargoSchemaError` aus.

### `@MaxDate(max: Date | Temporal | (() => Date | Temporal), message?: string)`

Validiert, dass das dekorierte Feld gleich oder vor dem angegebenen Maximum liegt. Akzeptiert einen festen Wert oder eine Funktion, die einen Wert für den dynamischen Vergleich zurückgibt.

- **`max`**: Der maximal erlaubte Wert, von derselben Art wie bei `@MinDate`.
- **`message`** (optional): Die Fehlermeldung, die angezeigt wird, wenn die Validierung fehlschlägt. Wenn weggelassen, wird eine Standardmeldung wie `startsAt must be on or before 18:00:00` verwendet.

### `@MinDuration(min: Temporal.Duration | string, message?: string)`

Validiert, dass ein `Temporal.Duration`-Feld mindestens der angegebenen Untergrenze entspricht. Erfordert Node.js 26 oder höher.

- **`min`**: Das Minimum als `Temporal.Duration` oder als ISO-8601-Dauer-String wie `'PT5M'`. Jahre, Monate und Wochen sind nicht erlaubt, da ihre Länge variiert; verwenden Sie `'P30D'` statt `'P1M'`.
- **`message`** (optional): Die Fehlermeldung, die angezeigt wird, wenn der Wert unter dem Minimum liegt. Wenn weggelassen, wird eine Standardmeldung wie `length must be at least PT5M` verwendet.

Ein Wert in Jahren, Monaten oder Wochen schlägt mit `<field> must be given in days or smaller units, such as P7D, not in years, months or weeks` fehl.

### `@MaxDuration(max: Temporal.Duration | string, message?: string)`

Validiert, dass ein `Temporal.Duration`-Feld höchstens der angegebenen Obergrenze entspricht. Erfordert Node.js 26 oder höher.

- **`max`**: Das Maximum in derselben Form wie bei `@MinDuration`.
- **`message`** (optional): Die Fehlermeldung, die angezeigt wird, wenn der Wert über dem Maximum liegt. Wenn weggelassen, wird eine Standardmeldung wie `length must be at most PT2H` verwendet.

Durations können negativ sein, sodass ein Feld mit nur `@MaxDuration` `-PT1H` akzeptiert. Fügen Sie `@MinDuration('PT0S')` hinzu, um negative Werte abzulehnen.

## Array-Validatoren

### `@ListContains(values: any[], comparator?: (expected, actual) => boolean, message?: string)`

Überprüft, ob das Array alle angegebenen Werte enthält. Unterstützt primitive Werte, Objekte, Date und gemischte Typen.

- **`values`**: Die Werte, die im Array vorhanden sein müssen.
- **`comparator`** (optional): Eine benutzerdefinierte Vergleichsfunktion `(expected, actual) => boolean`. Wenn angegeben, werden alle Vergleiche an diese Funktion delegiert, einschließlich primitiver Werte.
- **`message`** (optional): Die Fehlermeldung, die bei fehlgeschlagener Validierung angezeigt wird. Wenn weggelassen, wird eine Standardmeldung verwendet.

> **Warnung**: Der Objektvergleich verwendet standardmäßig tiefe Gleichheit. Die Leistung kann beeinträchtigt werden, wenn `values` viele Objekte oder tief verschachtelte Strukturen enthält. Erwägen Sie die Verwendung eines `comparator` für einen effizienteren oder flexibleren Vergleich.

### `@ListNotContains(values: any[], comparator?: (expected, actual) => boolean, message?: string)`

Überprüft, ob das Array KEINE der angegebenen Werte enthält. Unterstützt primitive Werte, Objekte, Date und gemischte Typen.

- **`values`**: Die Werte, die NICHT im Array vorhanden sein dürfen.
- **`comparator`** (optional): Eine benutzerdefinierte Vergleichsfunktion `(expected, actual) => boolean`. Wenn angegeben, werden alle Vergleiche an diese Funktion delegiert, einschließlich primitiver Werte.
- **`message`** (optional): Die Fehlermeldung, die bei fehlgeschlagener Validierung angezeigt wird. Wenn weggelassen, wird eine Standardmeldung verwendet.

> **Warnung**: Der Objektvergleich verwendet standardmäßig tiefe Gleichheit. Die Leistung kann beeinträchtigt werden, wenn `values` viele Objekte oder tief verschachtelte Strukturen enthält. Erwägen Sie die Verwendung eines `comparator` für einen effizienteren oder flexibleren Vergleich.

### `@ListMaxSize(max: number, message?: string)`

Überprüft, ob die Anzahl der Elemente im Array den angegebenen Höchstwert nicht überschreitet.

- **`max`**: Die maximale Anzahl von Elementen, die im Array erlaubt sind.
- **`message`** (optional): Die Fehlermeldung, die bei fehlgeschlagener Validierung angezeigt wird. Wenn weggelassen, wird eine Standardmeldung verwendet.

### `@ListMinSize(min: number, message?: string)`

Überprüft, ob das Array nicht weniger Elemente enthält als die angegebene Mindestanzahl.

- **`min`**: Die Mindestanzahl der im Array erlaubten Elemente.
- **`message`** (optional): Die Fehlermeldung, die bei fehlgeschlagener Validierung angezeigt wird. Wird dieser Parameter weggelassen, wird eine Standardmeldung verwendet.

### `@Each(...args: (Validator | Function)[])`

Validiert jedes einzelne Element innerhalb eines Arrays. Es kann andere Validierungs-Decorators oder benutzerdefinierte Validierungsfunktionen akzeptieren.

- `args`: Ein Validierungs-Decorator (z. B. @Min(5)) oder eine benutzerdefinierte Funktion (value: any) => boolean.

`@Each` umschließt ausschließlich Validierungs-Decorators. Ein Source-, Typ-Helfer-, Missing-value-, Transform- oder feldübergreifender Decorator wird bei der Registrierung der Route abgelehnt – `@Each(Enum(UserRole))` scheitert beispielsweise mit `@Each cannot wrap type-helper decorator(s): @Enum`.

## Feldübergreifende Validatoren

Feldübergreifende Validatoren laufen erst, wenn alle Felder des Objekts gebunden sind. Das referenzierte Feld kann daher an beliebiger Stelle der Klasse deklariert werden, auch als `@Virtual`-Feld. Ein leeres Array gilt als kein Wert.

### `@With(fieldName: string, message?: string)`

Validiert, dass, wenn das dekorierte Feld einen Wert hat, das angegebene Zielfeld (fieldName) ebenfalls einen Wert haben muss, wodurch eine zwingende Abhängigkeit zwischen den beiden Feldern hergestellt wird.

- **`fieldName`**: Der Name des Zielfelds, das ebenfalls einen Wert haben muss, wenn das dekorierte Feld einen Wert hat.
- **`message`** (optional): Die Fehlermeldung, die angezeigt wird, wenn die Validierung fehlschlägt. Wenn weggelassen, wird eine Standardmeldung verwendet.

### `@Without(fieldName: string, message?: string)`

Validiert, dass, wenn die dekorierte Eigenschaft einen Wert hat, die angegebene Zieleigenschaft KEINEN Wert haben darf, wodurch eine sich gegenseitig ausschließende Beziehung zwischen den beiden Eigenschaften hergestellt wird.

- **`fieldName`**: Der Name der Zieleigenschaft, die leer sein muss, wenn das dekorierte Feld einen Wert hat.
- **`message`** (optional): Die Fehlermeldung, die angezeigt wird, wenn die Validierung fehlschlägt. Wenn weggelassen, wird eine Standardmeldung verwendet.

## Anwendungsbeispiel

Hier ist ein vollständiges Beispiel, wie Validierungs-Decorators innerhalb einer Express-Anwendung verwendet werden.

```typescript
import express, { Request, Response, NextFunction } from 'express'
import { bindingCargo, getCargo, Body, Min, Max, Suffix, CargoValidationError } from 'express-cargo'

// 1. Definieren Sie eine Klasse mit Quell- und Validierungsregeln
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

// 2. Wenden Sie die bindingCargo-Middleware auf eine Route an
app.post('/assets', bindingCargo(CreateAssetRequest), (req: Request, res: Response) => {
    // 3. Wenn die Validierung erfolgreich ist, greifen Sie mit getCargo auf die Daten zu
    const assetData = getCargo<CreateAssetRequest>(req)
    res.json({
        message: 'Asset erfolgreich erstellt!',
        data: assetData,
    })
})

// 4. Fügen Sie eine Fehlerbehandlungs-Middleware hinzu, um Validierungsfehler abzufangen
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof CargoValidationError) {
        res.status(400).json({
            message: 'Validierung fehlgeschlagen',
            errors: err.errors.map(e => e.message),
        })
    } else {
        next(err)
    }
})

/*
Um diesen Endpunkt zu testen, senden Sie eine POST-Anfrage an /assets.

Beispiel für einen GÜLTIGEN Anfrage-Body:
{
    "name": "Mein-Asset",
    "type": "icon.png",
    "quantity": 10
}

Beispiel für einen UNGÜLTIGEN Anfrage-Body:
{
    "name": "Mein-Asset",
    "type": "icon.jpg", // Schlägt fehl bei @Suffix('.png')
    "quantity": 101     // Schlägt fehl bei @Max(100)
}
*/
```

Validierungsfehler werden als `CargoValidationError` ausgelöst, wie Schritt 4 des Beispiels zeigt. Die Fehlertypen, den empfohlenen Weg über `setCargoErrorHandler` und Beispielantworten finden Sie unter [Fehlerbehandlung](../examples/validation-errors.md).
