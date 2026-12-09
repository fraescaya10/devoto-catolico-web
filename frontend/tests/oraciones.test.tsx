import { act, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { startTransition, use, useState } from "react";
import { describe, expect, it, vi } from "vitest";

import ErrorState from "@/app/oraciones/error";
import { OracionesLista } from "@/components/Oraciones/OracionesLista";
import { parseOraciones } from "@/domain/oracion";

const data = [{ slug: "padre-nuestro", titulo: "Padre Nuestro", texto: "Padre nuestro..." }];

async function violations(container: HTMLElement) {
  const r = await axe.run(container, { runOnly: ["wcag2a", "wcag2aa"] });
  return r.violations;
}

describe("OracionesLista", () => {
  it("muestra cada oración", () => {
    render(<OracionesLista oraciones={data} />);
    expect(screen.getByRole("heading", { name: "Padre Nuestro" })).toBeInTheDocument();
  });

  it("muestra estado vacío", () => {
    render(<OracionesLista oraciones={[]} />);
    expect(screen.getByRole("status")).toHaveTextContent("Todavía no hay oraciones");
  });

  it("no tiene violaciones WCAG A/AA", async () => {
    const { container } = render(<OracionesLista oraciones={data} />);
    expect(await violations(container)).toEqual([]);
  });

  it("rechaza datos con forma inválida", () => {
    expect(() => parseOraciones([{ slug: 1 }])).toThrow();
  });
});

describe("ErrorState", () => {
  it("el error ofrece Reintentar que llama a retry y se deshabilita mientras reintenta", async () => {
    const retry = vi.fn();
    const pendiente = new Promise<never>(() => {});
    function Arnes() {
      const [espera, setEspera] = useState<Promise<never> | null>(null);
      if (espera) use(espera);
      const reintentar = () => {
        retry();
        startTransition(() => setEspera(pendiente));
      };
      return <ErrorState error={new Error("fallo")} retry={reintentar} />;
    }
    render(<Arnes />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    });
    const boton = screen.getByRole("button", { name: "Reintentando…" });
    expect(boton).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(boton);
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("el error no tiene violaciones WCAG A/AA", async () => {
    const { container } = render(<ErrorState error={new Error("fallo")} retry={vi.fn()} />);
    expect(await violations(container)).toEqual([]);
  });
});
