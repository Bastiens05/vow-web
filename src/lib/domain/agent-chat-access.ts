export function agentChatStatus(role: string | null | undefined): 401 | 403 | 200 {
  if (!role) return 401;
  if (role !== "vendor") return 403;
  return 200;
}

export function draftWasSentAutomatically(): false {
  return false;
}
