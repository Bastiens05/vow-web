export function contractStatusLabel(input: { signed: number; pending: number }): string {
  if (input.signed > 0 && input.pending === 0) return "Signé";
  if (input.pending > 0) return "À signer";
  if (input.signed > 0) return "Signé";
  return "—";
}

export function paymentStatusLabel(paid: boolean): string {
  return paid ? "Payée" : "Impayée";
}
