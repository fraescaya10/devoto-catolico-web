import { oracionesSchema, type Oracion } from "@/domain/oracion";
import { apiGet } from "@/lib/api";

export function fetchOraciones(): Promise<Oracion[]> {
  return apiGet("/api/v1/public/oraciones", oracionesSchema, { next: { revalidate: 60 } });
}
