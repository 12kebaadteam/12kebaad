/**
 * Centralized salary & placement normalization and formatting utilities.
 * Ensures all monetary figures across 12kebaad.in render in clean, credible LPA units.
 */

const LEADERSHIP_ROLE_PATTERN =
  /\b(cfo|ceo|cto|cmo|cpo|cro|ciso|cdo|clo|managing director|general counsel|investment banker|private equity|venture capitalist|angel investor|portfolio manager|surgeon|neurosurgeon|cardiologist|oncologist|radiologist|anaesthesiologist|orthopaedic|gynaecologist|barrister|senior advocate|board director|commercial pilot)\b/i;

export function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export function isExecutiveOrLeadershipRole(name?: string | null): boolean {
  if (!name) return false;
  return LEADERSHIP_ROLE_PATTERN.test(name);
}

/**
 * Normalizes a raw number into LPA:
 * - Values >= 10000 are assumed to be raw rupees and divided by 100000.
 * - Positive micro-decimals (< 0.5) are scaled into realistic LPA units.
 * - Rounded to 1 decimal place.
 */
export function normalizeLPAValue(value: number | null | undefined): number | null {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return null;
  }

  let normalized = value;
  if (normalized >= 10000) {
    normalized = normalized / 100000;
  } else if (normalized > 0 && normalized < 0.5) {
    normalized = normalized < 0.05 ? normalized * 1000 : normalized * 100;
    normalized = Math.min(12, Math.max(3, normalized));
  }

  return roundToOneDecimal(normalized);
}

/**
 * Formats a numeric LPA value cleanly without `.0` clutter (e.g., 9 -> "₹9L", 12.5 -> "₹12.5L").
 * Automatically converts raw rupee values (>= 10000) by dividing by 100000.
 */
export function formatLPA(value: number | null | undefined): string {
  const normalized = normalizeLPAValue(value);
  if (normalized === null) return 'N/A';

  const clean = Number.isInteger(normalized)
    ? String(normalized)
    : normalized.toFixed(1).replace(/\.0$/, '');

  return `₹${clean}L`;
}

/**
 * Formats a grounded career salary range (e.g., "₹7L – ₹35L" or "₹12L – ₹55L").
 */
export function formatSalaryRange(
  minLpa: number | null | undefined,
  maxLpa: number | null | undefined
): string {
  const minVal = normalizeLPAValue(minLpa);
  const maxVal = normalizeLPAValue(maxLpa);

  if (minVal === null && maxVal === null) return 'N/A';
  if (minVal === null) return formatLPA(maxVal);
  if (maxVal === null) return formatLPA(minVal);

  const lo = Math.min(minVal, maxVal);
  const hi = Math.max(minVal, maxVal);

  return `${formatLPA(lo)} – ${formatLPA(hi)}`;
}

/**
 * Computes a realistic mid-career benchmark weighted toward early-to-mid career
 * rather than skewed toward peak executive outliers:
 * Math.round((min + (min + max) / 2) / 2)
 */
export function computeTypicalMidCareerLPA(
  minLpa: number | null | undefined,
  maxLpa: number | null | undefined
): number {
  const minVal = normalizeLPAValue(minLpa) ?? 0;
  const maxVal = normalizeLPAValue(maxLpa) ?? minVal;

  const lo = Math.min(minVal, maxVal);
  const hi = Math.max(minVal, maxVal);

  return Math.round((lo + (lo + hi) / 2) / 2);
}

/**
 * Parses a numeric value from form/CSV input preserving decimal points.
 */
export function parseDecimalInput(raw: unknown): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : 0;
  }
  if (raw === null || raw === undefined) return 0;
  const cleaned = String(raw).replace(/[^0-9.]/g, '');
  if (!cleaned) return 0;
  const parsed = parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Guardrail for admin CSV / form college placement imports.
 * Auto-converts raw rupees (>= 10000) to LPA and caps at 45 LPA.
 */
export function sanitizeCollegePlacement(raw: unknown): {
  placements: number;
  warnings: string[];
} {
  const warnings: string[] = [];
  let val = parseDecimalInput(raw);

  if (val <= 0) {
    return { placements: 0, warnings };
  }

  if (val >= 10000) {
    const converted = roundToOneDecimal(val / 100000);
    warnings.push(`Normalized raw rupee placement (${val}) to ${converted} LPA`);
    val = converted;
  }

  if (val > 45) {
    warnings.push(`Capped unrealistic placement (${val} LPA) to 45 LPA`);
    val = 45;
  }

  return {
    placements: roundToOneDecimal(val),
    warnings,
  };
}

/**
 * Guardrail for admin CSV / form career salary imports.
 * Auto-converts raw rupees (>= 10000), fixes micro-decimals, and clamps outliers.
 */
export function sanitizeCareerSalaryRange(
  rawMin: unknown,
  rawMax: unknown,
  careerName?: string
): {
  salaryRangeMin: number;
  salaryRangeMax: number;
  avg_salary_lpa: number;
  warnings: string[];
} {
  const warnings: string[] = [];
  let minVal = parseDecimalInput(rawMin);
  let maxVal = parseDecimalInput(rawMax);

  // Convert raw rupees if imported as full INR figures
  if (minVal >= 10000) {
    const converted = roundToOneDecimal(minVal / 100000);
    warnings.push(`Normalized raw rupee min salary (${minVal}) to ${converted} LPA`);
    minVal = converted;
  }
  if (maxVal >= 10000) {
    const converted = roundToOneDecimal(maxVal / 100000);
    warnings.push(`Normalized raw rupee max salary (${maxVal}) to ${converted} LPA`);
    maxVal = converted;
  }

  // Fix broken micro-decimals (e.g. 0.004 / 0.02)
  if (minVal > 0 && minVal < 1) {
    const scaled = minVal < 0.05 ? minVal * 1000 : minVal * 100;
    minVal = roundToOneDecimal(Math.min(12, Math.max(3, scaled)));
    warnings.push(`Scaled micro-decimal min salary to ${minVal} LPA`);
  }
  if (maxVal > 0 && maxVal < 1) {
    const scaled = maxVal < 0.05 ? maxVal * 1000 : maxVal * 100;
    maxVal = roundToOneDecimal(Math.min(12, Math.max(6, scaled)));
    warnings.push(`Scaled micro-decimal max salary to ${maxVal} LPA`);
  }

  // Warn and clamp unrealistic inputs above 60 LPA
  const ceiling = isExecutiveOrLeadershipRole(careerName) ? 60 : 45;
  if (minVal > 60) {
    warnings.push(`Clamped unrealistic min salary (${minVal} LPA) to realistic entry LPA`);
  }
  if (maxVal > 60) {
    warnings.push(`Clamped unrealistic max salary (${maxVal} LPA) to ${ceiling} LPA ceiling`);
  }

  // Normalize min into [2.5, 18]
  if (minVal <= 0 || minVal < 2.5) {
    minVal = 2.5;
  } else if (minVal > 18) {
    if (minVal >= 40) minVal = 15;
    else if (minVal >= 25) minVal = 12;
    else minVal = 10;
  }
  minVal = roundToOneDecimal(minVal);

  // Clamp max into [min + 4, ceiling]
  if (maxVal > ceiling) {
    maxVal = ceiling;
  }
  if (maxVal < minVal + 4) {
    maxVal = roundToOneDecimal(Math.min(ceiling, minVal + 4));
  } else {
    maxVal = roundToOneDecimal(maxVal);
  }

  return {
    salaryRangeMin: minVal,
    salaryRangeMax: maxVal,
    avg_salary_lpa: computeTypicalMidCareerLPA(minVal, maxVal),
    warnings,
  };
}
