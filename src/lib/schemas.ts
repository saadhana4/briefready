import { z } from "zod";

export const MIN_REQUEST_LENGTH = 20;
export const MAX_REQUEST_LENGTH = 12000;

export const itemCategorySchema = z.enum([
  "deliverable",
  "feature",
  "constraint",
  "date",
  "responsibility",
]);

export const verificationStatusSchema = z.enum([
  "Confirmed",
  "Unclear",
  "Missing",
]);

export const decisionKeySchema = z.enum([
  "pages",
  "features",
  "content_provider",
  "deadline",
  "budget",
  "definition_of_done",
]);

export const analyseRequestSchema = z.object({
  text: z
    .string()
    .transform((v) => v.trim())
    .pipe(
      z
        .string()
        .min(
          MIN_REQUEST_LENGTH,
          `Please paste at least ${MIN_REQUEST_LENGTH} characters so there is enough context to analyse.`
        )
        .max(
          MAX_REQUEST_LENGTH,
          `Request is too long (maximum ${MAX_REQUEST_LENGTH.toLocaleString()} characters). Trim unrelated threads and try again.`
        )
    ),
});

export const geminiItemSchema = z.object({
  category: itemCategorySchema,
  summary: z.string().min(1).max(300),
  status: verificationStatusSchema,
  quote: z.string().max(600).nullable(),
  decisionKey: decisionKeySchema.nullable().optional().default(null),
  notes: z.string().max(400).nullable().optional().default(null),
  possibleMeanings: z.array(z.string().min(1).max(180)).max(3).optional().default([]),
});

export const geminiDecisionSchema = z.object({
  key: decisionKeySchema,
  status: verificationStatusSchema,
  summary: z.string().min(1).max(300),
  quote: z.string().max(600).nullable(),
  possibleMeanings: z.array(z.string().min(1).max(180)).max(3).optional().default([]),
});

export const geminiAnalysisSchema = z.object({
  projectTitle: z.string().min(1).max(120),
  items: z.array(geminiItemSchema).max(60),
  decisions: z.array(geminiDecisionSchema).max(12),
});

export type GeminiAnalysis = z.infer<typeof geminiAnalysisSchema>;
export type GeminiAnalysisInput = z.input<typeof geminiAnalysisSchema>;

export const uuidSchema = z.string().uuid("Invalid brief identifier.");

export const submitClientAnswersSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1).max(120),
        selectedMeaning: z.string().max(220).nullable().optional().default(null),
        customAnswer: z.string().max(1000).nullable().optional().default(null),
      })
    )
    .min(1, "Please answer at least one question before submitting.")
    .max(60),
});

export const reviewAnswersRequestSchema = z.object({
  decisions: z
    .array(
      z.object({
        answerId: z.string().uuid(),
        action: z.enum(["accept", "reject"]),
      })
    )
    .min(1)
    .max(60),
});
