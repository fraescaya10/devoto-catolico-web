import { z } from "zod";

export const errorApiSchema = z.object({
  code: z.string(),
  message: z.string(),
  request_id: z.string().optional(),
});
