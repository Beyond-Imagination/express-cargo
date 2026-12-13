import { Source } from '../types'
import { CargoClassMetadata } from '../metadata'

/**
 * Factory function to create property decorators for request data sourcing.
 * @param name - The decorator name as authored, reported in schema violation messages.
 * @param source - The internal source key used at binding time.
 * @param normalizeKey - Maps a string key to the form the request source stores it in.
 * @internal
 */
function createSourceDecorator(name: string, source: Source, normalizeKey?: (key: string) => string) {
    return (key?: string): PropertyDecorator => {
        return (target: any, propertyKey: string | symbol) => {
            const classMeta = new CargoClassMetadata(target)
            const fieldMeta = classMeta.getFieldMetadata(propertyKey)
            const sourceKey = key ?? propertyKey
            fieldMeta.setKey(normalizeKey && typeof sourceKey === 'string' ? normalizeKey(sourceKey) : sourceKey)
            fieldMeta.setSource(source)
            fieldMeta.pushAppliedDecorator({ name, category: 'source', args: [key] })
            classMeta.setFieldMetadata(propertyKey, fieldMeta)
            classMeta.setFieldList(propertyKey)
        }
    }
}

/**
 * Extracts a value from the request body.
 * @param key - Optional field name in the body. Defaults to the property name.
 * @example
 * ```ts
 * class BodyExample {
 *      @Body()
 *      username: string;
 *
 *      @Body('user_age')
 *      age: number;
 * }
 * ```
 */
export const Body = createSourceDecorator('Body', 'body')

/**
 * Extracts a value from the URL query parameters.
 * @param key - Optional query parameter name. Defaults to the property name.
 * @example
 * ```ts
 * class QueryExample {
 *      @Query('q')
 *      search: string;
 *
 *      @Query()
 *      page: number;
 * }
 * ```
 */
export const Query = createSourceDecorator('Query', 'query')

/**
 * Extracts a value from the URL path parameters.
 * @param key - Optional path parameter name. Defaults to the property name.
 * @example
 * ```ts
 * class ParamsExample {
 *      @Params('id')
 *      userId: string;
 * }
 * ```
 */
export const Params = createSourceDecorator('Params', 'params')

/**
 * Alias for `@Params`. Extracts a value from the URL path parameters.
 */
export const Uri = Params

/**
 * Extracts a value from the request headers.
 * Header names are case-insensitive: the key is lowercased to match `req.headers`,
 * so error `field`s report the lowercase name.
 * @param key - Optional header name. Defaults to the property name.
 * @example
 * ```ts
 * class HeaderExample {
 *      @Header('Authorization')
 *      token: string;
 * }
 * ```
 */
export const Header = createSourceDecorator('Header', 'header', key => key.toLowerCase())

/**
 * Extracts a value from the session object.
 * @param key - Optional session property key. Defaults to the property name.
 * @example
 * ```ts
 * class SessionExample {
 *      @Session()
 *      userId: string;
 * }
 * ```
 */
export const Session = createSourceDecorator('Session', 'session')

/**
 * Extracts a single uploaded file from a `multipart/form-data` request.
 * The file must already be parsed onto the request (multer by default) and is bound as-is.
 * @param key - Optional form field name. Defaults to the property name.
 * @example
 * ```ts
 * class UploadExample {
 *      @UploadedFile()
 *      avatar: Express.Multer.File;
 * }
 * ```
 */
export const UploadedFile = createSourceDecorator('UploadedFile', 'file')

/**
 * Extracts all uploaded files sharing a field name as an array.
 * @param key - Optional form field name. Defaults to the property name.
 * @example
 * ```ts
 * class UploadExample {
 *      @UploadedFiles('photos')
 *      gallery: Express.Multer.File[];
 * }
 * ```
 */
export const UploadedFiles = createSourceDecorator('UploadedFiles', 'files')
