import { useEffect, useMemo, useState } from "react";
import { api, formatApiError, formatBRL } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Plus, ChevronLeft, ChevronRight, MessageCircle, Search } from "lucide-react";

const statusList = ["agendado", "confirmado", "concluido", "cancelado"];
const statusLabel = { agendado: "Agendado", confirmado: "Confirmado", concluido: "Concluído", cancelado: "Cancelado" };
const statusColor = {
  agendado: "bg-stone-100 text-stone-700 border-stone-300",
  confirmado: "bg-blue-50 text-blue-700 border-blue-200",
  concluido: "bg-green-50 text-green-700 border-green-200",
  cancelado: "bg-red-50 text-red-700 border-red-200",
};

function startOfDay(d) { const x = new Date(d); x.setHours(0,0,0,0); return x; }
function startOfWeek(d) { const x = startOfDay(d); x.setDate(x.getDate() - x.getDay()); return x; }
function startOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate()+n); return x; }
function fmt(d) { return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" }); }
function fmtTime(iso) { return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }); }
function toLocalInput(d) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function Calendar() {
  const [view, setView] = useState("day"); // day | week | month
  const [cursor, setCursor] = useState(new Date());
  const [appts, setAppts] = useState([]);
  const [search, setSearch] = useState("");
  const [clients, setClients] = useState([]);
  const [services, setServices] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ client_id: "", service_id: "", start_time: "", end_time: "", status: "agendado", notes: "", price: "" });

  const range = useMemo(() => {
    if (view === "day") return [startOfDay(cursor), addDays(startOfDay(cursor), 1)];
    if (view === "week") {
      const s = startOfWeek(cursor);
      return [s, addDays(s, 7)];
    }
    const s = startOfMonth(cursor);
    const e = new Date(cursor.getFullYear(), cursor.getMonth()+1, 1);
    return [s, e];
  }, [view, cursor]);

  const load = async () => {
    const { data } = await api.get("/appointments", {
      params: { start: range[0].toISOString(), end: range[1].toISOString(), search },
    });
    setAppts(data);
  };
  useEffect(() => { load(); }, [view, cursor, search]);

  useEffect(() => {
    api.get("/clients").then((r) => setClients(r.data));
    api.get("/services").then((r) => setServices(r.data));
  }, []);

  const move = (delta) => {
    const c = new Date(cursor);
    if (view === "day") c.setDate(c.getDate()+delta);
    else if (view === "week") c.setDate(c.getDate()+7*delta);
    else c.setMonth(c.getMonth()+delta);
    setCursor(c);
  };

  const openCreate = (presetDate) => {
    setEditing(null);
    const start = presetDate || new Date();
    const end = new Date(start.getTime() + 30*60000);
    setForm({ client_id: "", service_id: "", start_time: toLocalInput(start), end_time: toLocalInput(end), status: "agendado", notes: "", price: "" });
    setOpen(true);
  };

  const openEdit = (a) => {
    setEditing(a);
    setForm({
      client_id: a.client_id,
      service_id: a.service_id,
      start_time: toLocalInput(new Date(a.start_time)),
      end_time: toLocalInput(new Date(a.end_time)),
      status: a.status,
      notes: a.notes || "",
      price: a.price ?? "",
    });
    setOpen(true);
  };

  const onServiceChange = (sid) => {
    const svc = services.find((s) => s.id === sid);
    const start = form.start_time ? new Date(form.start_time) : new Date();
    const end = svc ? new Date(start.getTime() + svc.duration_minutes*60000) : new Date(start.getTime()+30*60000);
    setForm({ ...form, service_id: sid, end_time: toLocalInput(end), price: svc?.price ?? "" });
  };

  const save = async () => {
    try {
      const payload = {
        ...form,
        start_time: new Date(form.start_time).toISOString(),
        end_time: new Date(form.end_time).toISOString(),
        price: form.price === "" ? null : Number(form.price),
      };
      if (editing) await api.put(`/appointments/${editing.id}`, payload);
      else await api.post("/appointments", payload);
      toast.success(editing ? "Agendamento atualizado" : "Agendamento criado");
      setOpen(false);
      load();
    } catch (e) {
      toast.error(formatApiError(e));
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Excluir agendamento?")) return;
    await api.delete(`/appointments/${id}`);
    load();
  };

  const changeStatus = async (id, status) => {
    await api.patch(`/appointments/${id}/status`, { status });
    load();
  };

  const apptsByDay = useMemo(() => {
    const m = new Map();
    appts.forEach((a) => {
      const key = new Date(a.start_time).toDateString();
      if (!m.has(key)) m.set(key, []);
      m.get(key).push(a);
    });
    return m;
  }, [appts]);

  return (
    <div className="space-y-6" data-testid="calendar-page">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-stone-900">Agenda</h1>
          <p className="mt-2 text-stone-600">Veja e gerencie seus agendamentos.</p>
        </div>
        <Button onClick={() => openCreate()} className="bg-[#C96D52] hover:bg-[#B35A41]" data-testid="new-appt-btn">
          <Plus className="h-4 w-4 mr-2" /> Novo agendamento
        </Button>
      </div>

      <Card className="p-4 bg-white border-stone-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => move(-1)} data-testid="cal-prev"><ChevronLeft className="h-4 w-4" /></Button>
            <div className="font-medium text-stone-900 capitalize min-w-[180px] text-center" data-testid="cal-cursor">
              {view === "month" ? cursor.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }) : fmt(cursor)}
            </div>
            <Button variant="outline" size="icon" onClick={() => move(1)} data-testid="cal-next"><ChevronRight className="h-4 w-4" /></Button>
            <Button variant="ghost" size="sm" onClick={() => setCursor(new Date())} data-testid="cal-today">Hoje</Button>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar cliente..." className="pl-9 w-52" data-testid="cal-search" />
            </div>
            <Tabs value={view} onValueChange={setView}>
              <TabsList>
                <TabsTrigger value="day" data-testid="view-day">Dia</TabsTrigger>
                <TabsTrigger value="week" data-testid="view-week">Semana</TabsTrigger>
                <TabsTrigger value="month" data-testid="view-month">Mês</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>

        {view === "day" && (
          <div className="space-y-2">
            {appts.length === 0 && <div className="text-stone-500 text-sm py-12 text-center">Nenhum agendamento neste dia.</div>}
            {appts.map((a) => (
              <ApptRow key={a.id} a={a} onEdit={openEdit} onDelete={remove} onStatus={changeStatus} />
            ))}
          </div>
        )}

        {view === "week" && (
          <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
            {Array.from({ length: 7 }).map((_, i) => {
              const d = addDays(range[0], i);
              const items = apptsByDay.get(d.toDateString()) || [];
              return (
                <div key={i} className="border border-stone-200 rounded-md p-3 min-h-[140px] bg-[#FDFCF8]">
                  <div className="text-xs uppercase tracking-wider text-stone-500 font-semibold">
                    {d.toLocaleDateString("pt-BR", { weekday: "short" })}
                  </div>
                  <div className="font-heading text-2xl font-medium">{d.getDate()}</div>
                  <div className="mt-2 space-y-1">
                    {items.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => openEdit(a)}
                        className={`w-full text-left text-xs px-2 py-1 rounded border ${statusColor[a.status]}`}
                        data-testid={`week-appt-${a.id}`}
                      >
                        {fmtTime(a.start_time)} · {a.client_name}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {view === "month" && (
          <MonthGrid cursor={cursor} apptsByDay={apptsByDay} onEdit={openEdit} onCreate={(d) => openCreate(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 9, 0))} />
        )}
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent data-testid="appt-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl">{editing ? "Editar agendamento" : "Novo agendamento"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Cliente *</Label>
              <Select value={form.client_id} onValueChange={(v) => setForm({ ...form, client_id: v })}>
                <SelectTrigger className="mt-1.5" data-testid="appt-client-select"><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Serviço *</Label>
              <Select value={form.service_id} onValueChange={onServiceChange}>
                <SelectTrigger className="mt-1.5" data-testid="appt-service-select"><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {services.map((s) => <SelectItem key={s.id} value={s.id}>{s.name} — {formatBRL(s.price)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Início</Label>
                <Input type="datetime-local" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} className="mt-1.5" data-testid="appt-start" />
              </div>
              <div>
                <Label>Término</Label>
                <Input type="datetime-local" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} className="mt-1.5" data-testid="appt-end" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger className="mt-1.5" data-testid="appt-status-select"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {statusList.map((s) => <SelectItem key={s} value={s}>{statusLabel[s]}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Valor (R$)</Label>
                <Input type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="mt-1.5" data-testid="appt-price" />
              </div>
            </div>
            <div>
              <Label>Observações</Label>
              <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="mt-1.5" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={save} disabled={!form.client_id || !form.service_id} className="bg-[#C96D52] hover:bg-[#B35A41]" data-testid="appt-save-btn">Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ApptRow({ a, onEdit, onDelete, onStatus }) {
  const wa = a.client_whatsapp || a.client_phone;
  return (
    <div className="flex items-center justify-between p-3 border border-stone-200 rounded-md" data-testid={`appt-row-${a.id}`}>
      <div className="flex items-center gap-4">
        <div className="font-heading text-lg font-medium text-stone-900 w-20">{fmtTime(a.start_time)}</div>
        <div>
          <div className="font-medium text-stone-900">{a.client_name}</div>
          <div className="text-xs text-stone-500">{a.service_name} · {formatBRL(a.price || 0)}</div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Select value={a.status} onValueChange={(v) => onStatus(a.id, v)}>
          <SelectTrigger className={`h-8 text-xs w-32 ${statusColor[a.status]}`} data-testid={`appt-status-${a.id}`}><SelectValue /></SelectTrigger>
          <SelectContent>
            {statusList.map((s) => <SelectItem key={s} value={s}>{statusLabel[s]}</SelectItem>)}
          </SelectContent>
        </Select>
        {wa && (
          <a
            href={`https://wa.me/${wa.replace(/\D/g, "")}?text=${encodeURIComponent(`Olá ${a.client_name}, confirmando seu horário em ${new Date(a.start_time).toLocaleString("pt-BR")}.`)}`}
            target="_blank" rel="noreferrer"
            className="rounded-md p-2 text-green-600 hover:bg-green-50"
            data-testid={`appt-wa-${a.id}`}
            title="Enviar lembrete via WhatsApp"
          >
            <MessageCircle className="h-4 w-4" />
          </a>
        )}
        <Button size="sm" variant="outline" onClick={() => onEdit(a)} data-testid={`appt-edit-${a.id}`}>Editar</Button>
        <Button size="sm" variant="ghost" onClick={() => onDelete(a.id)} className="text-red-600 hover:text-red-700 hover:bg-red-50">Excluir</Button>
      </div>
    </div>
  );
}

function MonthGrid({ cursor, apptsByDay, onEdit, onCreate }) {
  const first = startOfMonth(cursor);
  const start = startOfWeek(first);
  const cells = [];
  for (let i = 0; i < 42; i++) cells.push(addDays(start, i));
  const monthIdx = cursor.getMonth();
  return (
    <div className="grid grid-cols-7 gap-1">
      {["dom","seg","ter","qua","qui","sex","sáb"].map((d) => (
        <div key={d} className="text-xs uppercase tracking-wider text-stone-500 font-semibold p-2">{d}</div>
      ))}
      {cells.map((d, i) => {
        const items = apptsByDay.get(d.toDateString()) || [];
        const muted = d.getMonth() !== monthIdx;
        return (
          <div key={i} className={`min-h-[96px] border border-stone-200 rounded-md p-1.5 ${muted ? "bg-stone-50 text-stone-400" : "bg-white"}`}>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">{d.getDate()}</span>
              {!muted && (
                <button onClick={() => onCreate(d)} className="text-stone-400 hover:text-[#C96D52]" data-testid={`month-add-${d.toISOString().slice(0,10)}`}>
                  <Plus className="h-3 w-3" />
                </button>
              )}
            </div>
            <div className="space-y-1 mt-1">
              {items.slice(0, 3).map((a) => (
                <button key={a.id} onClick={() => onEdit(a)} className={`block w-full text-left text-[11px] truncate px-1 py-0.5 rounded border ${statusColor[a.status]}`}>
                  {fmtTime(a.start_time)} {a.client_name}
                </button>
              ))}
              {items.length > 3 && <div className="text-[10px] text-stone-500">+{items.length - 3} mais</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
