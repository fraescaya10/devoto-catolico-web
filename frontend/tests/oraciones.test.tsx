import { fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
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
  it("el error ofrece Reintentar que llama a reset", () => {
    const reset = vi.fn();
    render(<ErrorState error={new Error("fallo")} reset={reset} />);
    const boton = screen.getByRole("button", { name: "Reintentar" });
    expect(boton).toHaveAttribute("data-slot", "button");
    fireEvent.click(boton);
    expect(reset).toHaveBeenCalledTimes(1);
  });

  it("el error no tiene violaciones WCAG A/AA", async () => {
    const { container } = render(<ErrorState error={new Error("fallo")} reset={vi.fn()} />);
    expect(await violations(container)).toEqual([]);
  });
});
