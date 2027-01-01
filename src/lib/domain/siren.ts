/** Contrôle de Luhn utilisé par le SIREN (9 chiffres) et le SIRET (14 chiffres). */
export function luhnOk(digits: string): boolean {
  if (!/^\d+$/.test(digits)) return false;
  let sum = 0;
  let doubleDigit = false;
  for (let index = digits.length - 1; index >= 0; index -= 1) {
    let value = Number(digits[index]);
    if (doubleDigit) {
      value *= 2;
      if (value > 9) value -= 9;
    }
    sum += value;
    doubleDigit = !doubleDigit;
  }
  return sum % 10 === 0;
}

export function normalizeCompanyNumber(value: string): string {
  return value.replace(/\s/g, "");
}

export function sirenError(value: string): string | null {
  const digits = normalizeCompanyNumber(value);
  if (!digits) return null;
  if (!/^\d{9}$/.test(digits) || !luhnOk(digits)) {
    return "Saisissez les 9 chiffres de votre SIREN ou les 14 chiffres de votre SIRET.";
  }
  return null;
}

export function siretError(value: string): string | null {
  const digits = normalizeCompanyNumber(value);
  if (!digits) return null;
  if (!/^\d{14}$/.test(digits) || !luhnOk(digits)) {
    return "Saisissez les 9 chiffres de votre SIREN ou les 14 chiffres de votre SIRET.";
  }
  return null;
}

export function companyNumberError(value: string): string | null {
  const digits = normalizeCompanyNumber(value);
  if (!digits) return null;
  if (digits.length === 9) return sirenError(digits);
  if (digits.length === 14) return siretError(digits);
  return "Saisissez les 9 chiffres de votre SIREN ou les 14 chiffres de votre SIRET.";
}

export function sirenFromCompanyNumber(value: string): string {
  const digits = normalizeCompanyNumber(value);
  if (digits.length === 14) return digits.slice(0, 9);
  if (digits.length === 9) return digits;
  return "";
}
