import { TESTER_PROGRAM_ENDS_AT, applicationPurgeDue } from "@/lib/domain/beta-testers";
import { serviceClient } from "@/server/service";

export async function purgeExpiredTesterApplications(now = new Date()): Promise<number> {
  if (!applicationPurgeDue({ status: "refusee", programEndsAt: TESTER_PROGRAM_ENDS_AT, now })) return 0;
  const admin = serviceClient();
  if (!admin) return 0;
  const { data, error } = await admin.rpc("purge_tester_applications" as never, {
    p_program_ends_at: TESTER_PROGRAM_ENDS_AT,
  } as never);
  if (error) return 0;
  return typeof data === "number" ? data : 0;
}
