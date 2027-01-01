export const READ_ONLY_WRITE_MESSAGE =
  "Votre compte est en accès limité. Vous pouvez consulter vos mariages, vos documents et exporter vos données.";

export function vendorCanWrite(reason: string): boolean {
  return reason === "admin" || reason === "trial" || reason === "active" || reason === "tester" || reason === "couple";
}
