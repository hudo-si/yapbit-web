import { z } from "zod";

export const referralCode = z.uuidv4();
const email = z.string().trim().toLowerCase().pipe(z.email().max(254));

export const accessRequest = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("status") }),
  z.strictObject({ action: z.literal("send"), email, ref: referralCode.optional() }),
  z.strictObject({ action: z.literal("verify"), email, code: z.string().trim().regex(/^\d{6,10}$/) }),
  z.strictObject({ action: z.literal("signout") }),
]);

export const progressSchema = z.strictObject({
  referral_code: referralCode,
  verified_invites: z.int().nonnegative(),
});

export const accessResponse = z.discriminatedUnion("state", [
  z.strictObject({ state: z.literal("guest") }),
  z.strictObject({ state: z.literal("sent") }),
  z.strictObject({ state: z.literal("member"), progress: progressSchema }),
  z.strictObject({ state: z.literal("error"), message: z.string().min(1), verified: z.literal(true).optional() }),
]);

export type AccessRequest = z.infer<typeof accessRequest>;
export type AccessResponse = z.infer<typeof accessResponse>;
export type Progress = z.infer<typeof progressSchema>;
