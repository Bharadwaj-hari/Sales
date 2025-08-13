type RuleFn = (value: any, fieldName: string) => string | null;

export interface ValidationRuleSet {
  label: string;
  required?: boolean;
  isNumber?: boolean;
//   isEmail?: boolean;
}

export type ValidationRules<T> = {
  [K in keyof T]?: ValidationRuleSet;
};

const validators: Record<keyof Omit<ValidationRuleSet, "label">, RuleFn> = {
  required: (value, name) =>
    value === undefined || value === null || value === ""
      ? `${name} is required`
      : null,

  isNumber: (value, name) =>
    value !== "" && isNaN(Number(value)) ? `${name} must be a number` : null,

//   isEmail: (value, name) =>
//     value && !/^\S+@\S+\.\S+$/.test(value) ? `Invalid ${name.toLowerCase()}` : null,
};

export function validateForm<T extends Record<string, any>>(
  form: T,
  rules: ValidationRules<T>,
  customChecks?: (() => Partial<Record<keyof T | string, string>>)
): Partial<Record<keyof T | string, string>> {
  const errors: Partial<Record<keyof T | string, string>> = {};

  for (const field in rules) {
    const rule = rules[field];
    if (!rule) continue;

    const { label, ...fieldRules } = rule;
    const value = form[field];

    for (const ruleKey of Object.keys(fieldRules) as (keyof Omit<ValidationRuleSet, "label">)[]) {
      const check = fieldRules[ruleKey];
      if (check && validators[ruleKey]) {
        const error = validators[ruleKey](value, label);
        if (error) {
          errors[field] = error;
          break;
        }
      }
    }
  }

  if (customChecks) {
    Object.assign(errors, customChecks());
  }

  return errors;
}