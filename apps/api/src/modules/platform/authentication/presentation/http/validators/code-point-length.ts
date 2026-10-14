import { ValidateBy } from 'class-validator';

// Match the existing password rule: count Unicode code points, not UTF-16 units.
export function CodePointLength(min: number, max: number): PropertyDecorator {
  return ValidateBy({
    name: 'codePointLength',
    constraints: [min, max],
    validator: {
      validate(value: unknown): boolean {
        if (typeof value !== 'string') return false;
        const length = Array.from(value).length;
        return length >= min && length <= max;
      },
      defaultMessage: () =>
        `$property must contain between ${min} and ${max} Unicode code points`,
    },
  });
}
