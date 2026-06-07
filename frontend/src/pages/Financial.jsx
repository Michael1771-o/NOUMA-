import { useEffect, useState } from "react";
import { api, formatBRL } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Wallet, TrendingUp, Calendar } from "lucide-react";

const Stat = ({ label, total, count, icon: Icon, testid }) => (
  <Card className="p-6 bg-white border-stone-200" data-testid={testid}>
    <div className="flex items-start justify-between">
      <div>
        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-500">{label}</div>
        <div className="mt-3 font-heading text-3xl font-medium text-stone-900">{formatBRL(total)}</div>
        <div className="text-xs text-stone-500 mt-1">{count} atendimentos</div>
      </div>
      <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#F5F3EC] text-[#C96D52]">
        <Icon className="h-5 w-5" strokeWidth={1.75} />
      </div>
    </div>
  </Card>
);

export default function Financial() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/financial/summary").then((r) => setData(r.data));
  }, []);

  if (!data) return <div className="text-stone-500">Carregando…</div>;

  const chartData = data.last_7_days.map((d) => ({
    day: new Date(d.date).toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", ""),
    total: d.total,
  }));

  return (
    <div className="space-y-6" data-testid="financial-page">
      <div>
        <h1 className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-stone-900">Financeiro</h1>
        <p className="mt-2 text-stone-600">Acompanhe o faturamento do seu negócio.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Stat label="Diário" total={data.daily.total} count={data.daily.count} icon={Wallet} testid="fin-daily" />
        <Stat label="Semanal" total={data.weekly.total} count={data.weekly.count} icon={Calendar} testid="fin-weekly" />
        <Stat label="Mensal" total={data.monthly.total} count={data.monthly.count} icon={TrendingUp} testid="fin-monthly" />
      </div>

      <Card className="p-6 bg-white border-stone-200">
        <h2 className="font-heading text-xl font-medium text-stone-900 mb-4">Últimos 7 dias</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E8E4DB" />
              <XAxis dataKey="day" stroke="#78716C" fontSize={12} />
              <YAxis stroke="#78716C" fontSize={12} tickFormatter={(v) => `R$ ${v}`} />
              <Tooltip formatter={(v) => formatBRL(v)} contentStyle={{ background: "#fff", border: "1px solid #E8E4DB", borderRadius: 8 }} />
              <Bar dataKey="total" fill="#C96D52" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
