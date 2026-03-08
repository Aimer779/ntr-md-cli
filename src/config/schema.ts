import { z } from 'zod';
import { MD_FILE_TYPES, OPERATION_MODES } from '../types/common.js';

const templateSchema = z.object({
  root: z.string().nullable().optional(),
  sub: z.string().nullable().optional(),
});

const referenceSchema = z.object({
  format: z
    .string()
    .min(1)
    .refine((value) => value.includes('{source}'), {
      message: 'reference.format must contain {source}',
    })
    .refine((value) => !value.includes('{file}'), {
      message: 'reference.format cannot contain {file}',
    }),
});

const safetySchema = z.object({
  requireGit: z.boolean().optional(),
});

export const userConfigSchema = z
  .object({
    mode: z.enum(OPERATION_MODES).optional(),
    source: z.enum(MD_FILE_TYPES).optional(),
    target: z.enum(MD_FILE_TYPES).optional(),
    include: z.array(z.string().min(1)).optional(),
    exclude: z.array(z.string().min(1)).optional(),
    template: templateSchema.optional(),
    reference: referenceSchema.optional(),
    safety: safetySchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (value.source !== undefined && value.target !== undefined && value.source === value.target) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'source and target must be different',
        path: ['target'],
      });
    }
  });
