import { useEffect, useState } from "react";
import { api, formatBRL } from "@/lib/api";
import { Card } from "@/components/ui/card";

export default function History() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    api.get("/financial/history").then((r) => setItems(r.data));
  }, []);

  return (
    <div className="space-y-6" data-testid="history-page">
      <div>
        <h1 className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-stone-900">Histórico de Atendimentos</h1>
        <p className="mt-2 text-stone-600">Todos os atendimentos concluídos.</p>
      </div>

      <Card className="bg-white border-stone-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-[#F5F3EC]">
              <tr>
                <th className="text-left text-xs font-semibold uppercase tracking-wider text-stone-500 py-3 px-4">Cliente</th>
                <th className="text-left text-xs font-semibold uppercase tracking-wider text-stone-500 py-3 px-4">Serviço</th>
                <th className="text-left text-xs font-semibold uppercase tracking-wider text-stone-500 py-3 px-4 hidden md:table-cell">Data</th>
                <th className="text-right text-xs font-semibold uppercase tracking-wider text-stone-500 py-3 px-4">Valor</th>
                <th className="text-left text-xs font-semibold uppercase tracking-wider text-stone-500 py-3 px-4 hidden lg:table-cell">Obs.</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 && <tr><td colSpan={5} className="py-12 text-center text-stone-500">Nenhum atendimento concluído ainda.</td></tr>}
              {items.map((h) => (
                <tr key={h.id} className="border-t border-stone-200" data-testid={`history-row-${h.id}`}>
                  <td className="py-4 px-4 font-medium text-stone-900">{h.client_name}</td>
                  <td className="py-4 px-4 text-stone-700">{h.service_name}</td>
                  <td className="py-4 px-4 text-stone-600 hidden md:table-cell">{new Date(h.start_time).toLocaleString("pt-BR")}</td>
                  <td className="py-4 px-4 text-right font-medium text-[#C96D52]">{formatBRL(h.price || 0)}</td>
                  <td className="py-4 px-4 text-stone-600 hidden lg:table-cell">{h.notes || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
