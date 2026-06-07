import { useEffect, useState } from "react";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Clock } from "lucide-react";

const empty = { name: "", duration_minutes: 30, price: 0, category: "", description: "", photo_url: "", active: true };

export default function Services() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);

  const load = async () => {
    const { data } = await api.get("/services");
    setItems(data);
  };
  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditing(null); setForm(empty); setOpen(true); };
  const openEdit = (s) => {
    setEditing(s);
    setForm({
      name: s.name,
      duration_minutes: s.duration_minutes,
      price: s.price,
      category: s.category || "",
      description: s.description || "",
      photo_url: s.photo_url || "",
      active: s.active !== false,
    });
    setOpen(true);
  };

  const save = async () => {
    try {
      const payload = { ...form, duration_minutes: Number(form.duration_minutes), price: Number(form.price) };
      if (editing) await api.put(`/services/${editing.id}`, payload);
      else await api.post("/services", payload);
      toast.success(editing ? "Serviço atualizado" : "Serviço criado");
      setOpen(false);
      load();
    } catch (e) { toast.error(formatApiError(e)); }
  };

  const toggleActive = async (s) => {
    try {
      await api.put(`/services/${s.id}`, {
        name: s.name,
        duration_minutes: s.duration_minutes,
        price: s.price,
        category: s.category || "",
        description: s.description || "",
        photo_url: s.photo_url || "",
        active: !(s.active !== false),
      });
      load();
    } catch (e) { toast.error(formatApiError(e)); }
  };

  const remove = async (id) => {
    if (!window.confirm("Excluir serviço?")) return;
    await api.delete(`/services/${id}`);
    toast.success("Serviço excluído");
    load();
  };

  return (
    <div className="space-y-6" data-testid="services-page">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-stone-900">Serviços</h1>
          <p className="mt-2 text-stone-600">Cadastre os serviços oferecidos. Apenas serviços ativos aparecem na página pública.</p>
        </div>
        <Button onClick={openCreate} className="bg-[#C96D52] hover:bg-[#B35A41]" data-testid="new-service-btn">
          <Plus className="h-4 w-4 mr-2" /> Novo serviço
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.length === 0 && (
          <Card className="col-span-full p-12 text-center bg-white border-stone-200">
            <p className="text-stone-500">Nenhum serviço cadastrado. Adicione seu primeiro serviço.</p>
          </Card>
        )}
        {items.map((s) => {
          const isActive = s.active !== false;
          return (
            <Card key={s.id} className={`p-5 bg-white border-stone-200 hover:shadow-md transition-shadow ${!isActive ? "opacity-60" : ""}`} data-testid={`service-card-${s.id}`}>
              {s.photo_url && (
                <img src={s.photo_url} alt="" className="h-28 w-full object-cover rounded-md mb-3" />
              )}
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                  <div className="text-xs uppercase tracking-wider text-stone-500 font-semibold">{s.category || "Geral"}</div>
                  <div className="font-heading text-xl font-medium text-stone-900 mt-1">{s.name}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={isActive} onCheckedChange={() => toggleActive(s)} data-testid={`service-active-${s.id}`} />
                </div>
              </div>
              {s.description && <p className="text-sm text-stone-600 mt-1 line-clamp-2">{s.description}</p>}
              <div className="flex items-center gap-3 mt-3 text-sm text-stone-600">
                <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {s.duration_minutes} min</span>
              </div>
              <div className="mt-2 font-heading text-2xl font-medium text-[#C96D52]">R$ {Number(s.price).toFixed(2).replace(".", ",")}</div>
              <div className="flex items-center justify-end gap-1 mt-3">
                <button onClick={() => openEdit(s)} className="rounded-md p-2 text-stone-600 hover:bg-stone-100" data-testid={`service-edit-${s.id}`}>
                  <Pencil className="h-4 w-4" />
                </button>
                <button onClick={() => remove(s.id)} className="rounded-md p-2 text-red-600 hover:bg-red-50" data-testid={`service-delete-${s.id}`}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent data-testid="service-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl">{editing ? "Editar serviço" : "Novo serviço"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            <div>
              <Label>Nome *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1.5" data-testid="service-name-input" />
            </div>
            <div>
              <Label>Descrição</Label>
              <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1.5" data-testid="service-description-input" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Duração (min)</Label>
                <Input type="number" value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })} className="mt-1.5" data-testid="service-duration-input" />
              </div>
              <div>
                <Label>Preço (R$)</Label>
                <Input type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="mt-1.5" data-testid="service-price-input" />
              </div>
            </div>
            <div>
              <Label>Categoria</Label>
              <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Cabelo, Barba, Estética..." className="mt-1.5" data-testid="service-category-input" />
            </div>
            <div>
              <Label>URL da foto</Label>
              <Input value={form.photo_url} onChange={(e) => setForm({ ...form, photo_url: e.target.value })} placeholder="https://..." className="mt-1.5" data-testid="service-photo-input" />
            </div>
            <div className="flex items-center justify-between rounded-md border border-stone-200 p-3">
              <div>
                <div className="font-medium text-stone-900 text-sm">Serviço ativo</div>
                <div className="text-xs text-stone-500">Quando inativo, não aparece na página pública.</div>
              </div>
              <Switch checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} data-testid="service-active-switch" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={save} disabled={!form.name} className="bg-[#C96D52] hover:bg-[#B35A41]" data-testid="service-save-btn">Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
