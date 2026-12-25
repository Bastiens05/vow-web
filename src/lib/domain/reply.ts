export type ReplyTarget = { vendorUserId: string; name: string };

/** Une réponse n'existe que si l'autre personne a écrit. Un prestataire présent ne suffit pas. */
export function receivedReply(input: {
  role: "couple" | "vendor";
  userId: string;
  messages: readonly { authorId: string; vendorUserId: string | null }[];
  vendorName: (vendorUserId: string) => string;
}): ReplyTarget | null {
  const incoming = input.messages.find((message) => {
    if (!message.vendorUserId || message.authorId === input.userId) return false;
    if (input.role === "vendor") return message.vendorUserId === input.userId;
    return true;
  });
  if (!incoming?.vendorUserId) return null;
  if (input.role === "vendor") return { vendorUserId: input.userId, name: "les mariés" };
  return { vendorUserId: incoming.vendorUserId, name: input.vendorName(incoming.vendorUserId) };
}
