import { z } from "zod";

export const NewsContentSchema = z.object({
  title: z.string().trim().min(1).max(52),
  summary: z.string().trim().min(1).max(140),
  points: z.array(z.string().trim().min(1).max(70)).length(3),
  sourceName: z.string().trim().min(1).max(80),
  sourceUrl: z.string().url(),
  publishedAt: z.string().datetime({ offset: true }),
  category: z.string().trim().min(1).max(40),
  needsReview: z.boolean().default(false)
});

export type NewsContent = z.infer<typeof NewsContentSchema>;
