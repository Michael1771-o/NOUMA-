import { useEffect, useState } from "react";
import { api, formatBRL } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { ShoppingBag, DollarSign, Clock, TrendingUp } from "lucide-react";

const Stat = ({ label, value, icon: Icon, testid }) => (
  <Card className="p-6 bg-white border-stone-200" data-testid={testid}>
    <div className="flex items-start justify-between">
      <div>
        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-500">{label}</div>
        <div className="mt-3 font-heading text-3xl font-medium text-stone-900">{value}</div>
      </div>
      <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#F5F3EC] text-[#C96D52]">
        <Icon className="h-5 w-5" strokeWidth={1.75} />
      </div>
    </div>
  </Card>
);

export default function StoreDashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    const fetchData = () => api.get("/store/dashboard").then((r) => setData(r.data)).catch(() => {});
    fetchData();
    const id = setInterval(fetchData, 8000);
    return () => clearInterval(id);
  }, []);

  if (!data) return <div className="text-stone-500">Carregando…</div>;

  return (
    <div className="space-y-8" data-testid="store-dashboard">
      <div>
        <h1 className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-stone-900">Painel da Loja</h1>
        <p className="mt-2 text-stone-600">Visão geral dos pedidos e vendas.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <Stat label="Pedidos Hoje" value={data.today_count} icon={ShoppingBag} testid="stat-orders-today" />
        <Stat label="Faturamento Hoje" value={formatBRL(data.today_revenue)} icon={DollarSign} testid="stat-revenue-today" />
        <Stat label="Pedidos Pendentes" value={data.pending_orders} icon={Clock} testid="stat-pending" />
      </div>

      <Card className="p-6 bg-white border-stone-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-heading text-xl font-medium text-stone-900">Mais vendidos</h2>
          <TrendingUp className="h-4 w-4 text-stone-400" />
        </div>
        <div className="space-y-2" data-testid="top-products-list">
          {data.top_products.length === 0 && (
            <p className="text-sm text-stone-500">Sem dados ainda. Receba seu primeiro pedido para ver estatísticas.</p>
          )}
          {data.top_products.map((p, idx) => (
            <div key={p.product_id} className="flex items-center justify-between p-3 rounded-md border border-stone-200 hover:bg-[#FDFCF8]">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#F5F3EC] text-[#C96D52] font-heading font-semibold">{idx + 1}</div>
                <div>
                  <div className="font-medium text-stone-900">{p.name}</div>
                  <div className="text-xs text-stone-500">{p.qty} vendido(s)</div>
                </div>
              </div>
              <div className="font-heading text-lg text-[#C96D52]">{formatBRL(p.revenue)}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
