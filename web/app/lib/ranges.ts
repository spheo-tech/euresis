import { EXPERIENCE_OPTIONS, FRESHER_MONTHS, SALARY_OPTIONS, type RangeOption } from "~/data/experience-options";

export interface SelectOption {
  label: string;
  value: string;
}

export function toSelectOptions(options: readonly RangeOption[]): SelectOption[] {
  return options.map((option) => ({ label: option.label, value: String(option.value) }));
}

export function toSelectOptionsFromNames(names: readonly string[]): SelectOption[] {
  return names.map((name) => ({ label: name, value: name }));
}

export function withUnlistedValue(options: SelectOption[], current: string): SelectOption[] {
  if (!current || options.some((option) => option.value === current)) return options;
  return [...options, { label: current, value: current }];
}

export function isFresher(totalExperienceMonths: number): boolean {
  return totalExperienceMonths <= FRESHER_MONTHS;
}

function nearestValue(options: readonly RangeOption[], target: number): number {
  return options.reduce(
    (closest, option) =>
      Math.abs(option.value - target) < Math.abs(closest - target) ? option.value : closest,
    options[0]!.value,
  );
}

export function nearestExperienceMonths(months: number): number {
  if (months <= 0) return FRESHER_MONTHS;
  return nearestValue(EXPERIENCE_OPTIONS, months);
}

export function nearestSalary(amount: number | null): string {
  if (amount == null || amount <= 0) return "";
  return String(nearestValue(SALARY_OPTIONS, amount));
}

export function parseAmount(value: string): number | null {
  const amount = Number(value.replace(/[^\d]/g, ""));
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

export const EXPERIENCE_SELECT = toSelectOptions(EXPERIENCE_OPTIONS);
export const SALARY_SELECT = toSelectOptions(SALARY_OPTIONS);
