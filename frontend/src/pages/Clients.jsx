import { useEffect, useState } from "react";
import { api, formatApiError, formatBRL } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, MessageCircle, Search, History as HistoryIcon, Phone } from "lucide-react";

const empty = { name: "", phone: "", whatsapp: "", birth_date: "", notes: "" };

export default function Clients() {
  const [clients, setClients] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [search, setSearch] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState([]);
  const [historyClient, setHistoryClient] = useState(null);

  const load = async () => {
    const { data } = await api.get("/clients", { params: { search } });
    setClients(data);
  };

  useEffect(() => { load(); }, [search]);

  const openCreate = () => { setEditing(null); setForm(empty); setOpen(true); };
  const openEdit = (c) => {
    setEditing(c);
    setForm({
      name: c.name || "",
      phone: c.phone || "",
      whatsapp: c.whatsapp || "",
      birth_date: c.birth_date || "",
      notes: c.notes || "",
    });
    setOpen(true);
  };

  const save = async () => {
    try {
      if (editing) {
        await api.put(`/clients/${editing.id}`, form);
        toast.success("Cliente atualizado");
      } else {
        await api.post("/clients", form);
        toast.success("Cliente criado");
      }
      setOpen(false);
      load();
    } catch (e) {
      toast.error(formatApiError(e));
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Excluir cliente?")) return;
    await api.delete(`/clients/${id}`);
    toast.success("Cliente excluído");
    load();
  };

  const showHistory = async (c) => {
    setHistoryClient(c);
    const { data } = await api.get(`/clients/${c.id}/history`);
    setHistory(data);
    setHistoryOpen(true);
  };

  return (
    <div className="space-y-6" data-testid="clients-page">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-stone-900">Clientes</h1>
          <p className="mt-2 text-stone-600">Cadastre e gerencie seus clientes.</p>
        </div>
        <Button onClick={openCreate} className="bg-[#C96D52] hover:bg-[#B35A41]" data-testid="new-client-btn">
          <Plus className="h-4 w-4 mr-2" /> Novo cliente
        </Button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar cliente..."
          className="pl-10"
          data-testid="search-clients-input"
        />
      </div>

      <Card className="bg-white border-stone-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-[#F5F3EC]">
              <tr>
                <th className="text-left text-xs font-semibold uppercase tracking-wider text-stone-500 py-3 px-4">Nome</th>
                <th className="text-left text-xs font-semibold uppercase tracking-wider text-stone-500 py-3 px-4">Telefone</th>
                <th className="text-left text-xs font-semibold uppercase tracking-wider text-stone-500 py-3 px-4 hidden md:table-cell">Aniversário</th>
                <th className="text-right text-xs font-semibold uppercase tracking-wider text-stone-500 py-3 px-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {clients.length === 0 && (
                <tr><td colSpan={4} className="py-12 text-center text-stone-500">Nenhum cliente cadastrado ainda.</td></tr>
              )}
              {clients.map((c) => {
                const wa = c.whatsapp || c.phone;
                return (
                  <tr key={c.id} className="border-t border-stone-200 hover:bg-[#FDFCF8]" data-testid={`client-row-${c.id}`}>
                    <td className="py-4 px-4 font-medium text-stone-900">{c.name}</td>
                    <td className="py-4 px-4 text-stone-700">{c.phone}</td>
                    <td className="py-4 px-4 text-stone-700 hidden md:table-cell">{c.birth_date || "—"}</td>
                    <td className="py-4 px-4">
                      <div className="flex items-center justify-end gap-1">
                        {wa && (
                          <a
                            href={`https://wa.me/${wa.replace(/\D/g, "")}`}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-md p-2 text-green-600 hover:bg-green-50"
                            data-testid={`client-whatsapp-${c.id}`}
                          >
                            <MessageCircle className="h-4 w-4" />
                          </a>
                        )}
                        <button onClick={() => showHistory(c)} className="rounded-md p-2 text-stone-600 hover:bg-stone-100" data-testid={`client-history-${c.id}`}>
                          <HistoryIcon className="h-4 w-4" />
                        </button>
                        <button onClick={() => openEdit(c)} className="rounded-md p-2 text-stone-600 hover:bg-stone-100" data-testid={`client-edit-${c.id}`}>
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button onClick={() => remove(c.id)} className="rounded-md p-2 text-red-600 hover:bg-red-50" data-testid={`client-delete-${c.id}`}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent data-testid="client-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl">{editing ? "Editar cliente" : "Novo cliente"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nome completo *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1.5" data-testid="client-name-input" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Telefone</Label>
                <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1.5" data-testid="client-phone-input" />
              </div>
              <div>
                <Label>WhatsApp</Label>
                <Input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} className="mt-1.5" data-testid="client-whatsapp-input" />
              </div>
            </div>
            <div>
              <Label>Data de nascimento</Label>
              <Input type="date" value={form.birth_date || ""} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} className="mt-1.5" data-testid="client-birthdate-input" />
            </div>
            <div>
              <Label>Observações</Label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={3} className="mt-1.5" data-testid="client-notes-input" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} data-testid="client-cancel-btn">Cancelar</Button>
            <Button onClick={save} disabled={!form.name} className="bg-[#C96D52] hover:bg-[#B35A41]" data-testid="client-save-btn">Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl">Histórico — {historyClient?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {history.length === 0 && <p className="text-sm text-stone-500">Sem atendimentos.</p>}
            {history.map((h) => (
              <div key={h.id} className="flex items-center justify-between border border-stone-200 rounded-md p-3 text-sm">
                <div>
                  <div className="font-medium text-stone-900">{h.service_name}</div>
                  <div className="text-xs text-stone-500">{new Date(h.start_time).toLocaleString("pt-BR")}</div>
                </div>
                <div className="font-medium text-[#C96D52]">{formatBRL(h.price)}</div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
