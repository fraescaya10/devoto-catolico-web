import { z } from "zod";

import { oracionSchema, type Oracion } from "@/domain/oracion";
import { apiGet } from "@/lib/api";

export function fetchOraciones(): Promise<Oracion[]> {
  return apiGet("/api/v1/public/oraciones", z.array(oracionSchema), { next: { revalidate: 60 } });
}
