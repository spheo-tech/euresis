export interface RangeOption {
  label: string;
  value: number;
}

export const FRESHER_MONTHS = 0;

export const EXPERIENCE_OPTIONS: readonly RangeOption[] = [
  { label: "Fresher (0 years)", value: FRESHER_MONTHS },
  { label: "0 - 1 year", value: 6 },
  { label: "1 - 2 years", value: 18 },
  { label: "2 - 4 years", value: 36 },
  { label: "4 - 6 years", value: 60 },
  { label: "6 - 8 years", value: 84 },
  { label: "8 - 10 years", value: 108 },
  { label: "10 - 15 years", value: 150 },
  { label: "15+ years", value: 200 },
];

export const SALARY_OPTIONS: readonly RangeOption[] = [
  { label: "Up to ₹3 LPA", value: 200_000 },
  { label: "₹3 - 5 LPA", value: 300_000 },
  { label: "₹5 - 8 LPA", value: 500_000 },
  { label: "₹8 - 12 LPA", value: 800_000 },
  { label: "₹12 - 18 LPA", value: 1_200_000 },
  { label: "₹18 - 25 LPA", value: 1_800_000 },
  { label: "₹25 - 35 LPA", value: 2_500_000 },
  { label: "₹35 - 50 LPA", value: 3_500_000 },
  { label: "₹50 LPA+", value: 5_000_000 },
];

export const MAX_PREFERENCES = 20;
