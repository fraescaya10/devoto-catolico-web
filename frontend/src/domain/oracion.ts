import { z } from "zod";

export const oracionSchema = z.object({
  slug: z.string(),
  titulo: z.string(),
  texto: z.string(),
});

export type Oracion = z.infer<typeof oracionSchema>;

export const oracionesSchema = z.array(oracionSchema);

export function parseOraciones(data: unknown): Oracion[] {
  return oracionesSchema.parse(data);
}
