import { z } from "zod";

export const contactTopics = ["Feedback", "Partnerships", "Integrations"] as const;

export const contactSchema = z.strictObject({
  name: z.string().trim().max(80).regex(/^[^\r\n]*$/).optional(),
  email: z.string().trim().pipe(z.email().max(254)),
  topic: z.enum(contactTopics).or(z.literal("")).optional(),
  message: z.string().trim().min(1).max(1_200),
});

export type ContactInput = z.infer<typeof contactSchema>;

export function contactSubject({ topic }: ContactInput) {
  return topic ? `Yapbit - ${topic}` : "Yapbit message";
}
