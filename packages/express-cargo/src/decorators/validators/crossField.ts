import { CargoErrorMessage } from '../../types'
import { CrossFieldValidatorRule } from '../../validatorRule'
import { addValidator } from './addValidator'

// An empty array counts as no value, like an empty string.
function hasValue(value: unknown): boolean {
    return Array.isArray(value) ? value.length > 0 : !!value
}

/**
 * Validates that if the decorated property has a value, the specified field must also be present.
 * An empty array counts as no value.
 * @param fieldName - The name of the required field.
 * @param message - Optional custom error message.
 */
export function With(fieldName: string, message?: CargoErrorMessage): PropertyDecorator {
    return (target, propertyKey): void => {
        addValidator(
            target,
            propertyKey,
            new CrossFieldValidatorRule(
                propertyKey,
                'with',
                (value: unknown, instance?: Record<string | symbol, any>) => !(hasValue(value) && !hasValue(instance?.[fieldName])),
                message || `${String(propertyKey)} requires ${fieldName}`,
            ),
            { name: With.name, category: 'validator', args: [fieldName] },
        )
    }
}

/**
 * Validates that if the decorated property has a value, the specified field must NOT be present.
 * An empty array counts as no value.
 * @param fieldName - The name of the field that must be absent.
 * @param message - Optional custom error message.
 */
export function Without(fieldName: string, message?: CargoErrorMessage): PropertyDecorator {
    return (target, propertyKey): void => {
        addValidator(
            target,
            propertyKey,
            new CrossFieldValidatorRule(
                propertyKey,
                'without',
                (value: unknown, instance?: Record<string | symbol, any>) => !(hasValue(value) && hasValue(instance?.[fieldName])),
                message || `${String(propertyKey)} cannot exist with ${fieldName}`,
            ),
            { name: Without.name, category: 'validator', args: [fieldName] },
        )
    }
}
