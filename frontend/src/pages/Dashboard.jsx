import { useEffect, useState } from "react";
import { api, formatBRL } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Users, CalendarDays, Wallet, Clock, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";

const StatCard = ({ label, value, icon: Icon, testid }) => (
  <Card className="p-6 bg-white border border-stone-200 rounded-lg" data-testid={testid}>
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

const statusStyles = {
  agendado: "bg-stone-100 text-stone-700",
  confirmado: "bg-blue-50 text-blue-700",
  concluido: "bg-green-50 text-green-700",
  cancelado: "bg-red-50 text-red-700",
};

const statusLabel = {
  agendado: "Agendado",
  confirmado: "Confirmado",
  concluido: "Concluído",
  cancelado: "Cancelado",
};

export default function Dashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/dashboard").then((r) => setData(r.data));
  }, []);

  if (!data) return <div className="text-stone-500">Carregando…</div>;

  const formatDateTime = (iso) =>
    new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

  return (
    <div className="space-y-8" data-testid="dashboard-page">
      <div>
        <h1 className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-stone-900">Dashboard</h1>
        <p className="mt-2 text-stone-600">Visão geral do seu negócio hoje.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <StatCard label="Clientes" value={data.total_clients} icon={Users} testid="stat-clients" />
        <StatCard label="Agendamentos Hoje" value={data.today_appointments_count} icon={CalendarDays} testid="stat-today-appts" />
        <StatCard label="Faturamento Hoje" value={formatBRL(data.today_revenue)} icon={Wallet} testid="stat-today-revenue" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 bg-white border border-stone-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading text-xl font-medium text-stone-900">Próximos Horários</h2>
            <Link to="/app/agenda" className="text-sm text-[#C96D52] hover:text-[#B35A41]">Ver agenda →</Link>
          </div>
          <div className="space-y-3" data-testid="upcoming-list">
            {data.upcoming.length === 0 && (
              <p className="text-sm text-stone-500">Nenhum agendamento futuro.</p>
            )}
            {data.upcoming.map((a) => (
              <div key={a.id} className="flex items-center justify-between p-3 rounded-md border border-stone-200 hover:bg-[#F5F3EC] transition-colors">
                <div className="flex items-center gap-3">
                  <Clock className="h-4 w-4 text-stone-500" strokeWidth={1.75} />
                  <div>
                    <div className="font-medium text-stone-900">{a.client_name}</div>
                    <div className="text-xs text-stone-500">{a.service_name} · {formatDateTime(a.start_time)}</div>
                  </div>
                </div>
                <span className={`text-xs px-2 py-1 rounded ${statusStyles[a.status]}`}>{statusLabel[a.status]}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6 bg-white border border-stone-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading text-xl font-medium text-stone-900">Hoje</h2>
            <span className="text-xs uppercase tracking-wider text-stone-500">{data.today_appointments.length} agendamentos</span>
          </div>
          <div className="space-y-3" data-testid="today-list">
            {data.today_appointments.length === 0 && (
              <p className="text-sm text-stone-500">Nenhum atendimento marcado para hoje.</p>
            )}
            {data.today_appointments.map((a) => {
              const wa = a.client_whatsapp || a.client_phone;
              return (
                <div key={a.id} className="flex items-center justify-between p-3 rounded-md border border-stone-200">
                  <div>
                    <div className="font-medium text-stone-900">{a.client_name}</div>
                    <div className="text-xs text-stone-500">
                      {new Date(a.start_time).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} · {a.service_name}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-1 rounded ${statusStyles[a.status]}`}>{statusLabel[a.status]}</span>
                    {wa && (
                      <a
                        href={`https://wa.me/${wa.replace(/\D/g, "")}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-md p-1.5 text-green-600 hover:bg-green-50"
                        data-testid={`whatsapp-${a.id}`}
                      >
                        <MessageCircle className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
