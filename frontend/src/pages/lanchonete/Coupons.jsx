import { useEffect, useState } from "react";
import { api, formatApiError, formatBRL } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Tag } from "lucide-react";

const empty = { code: "", description: "", discount_type: "percent", discount_value: 0, min_order: 0, active: true };

export default function Coupons() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);

  const load = async () => { const { data } = await api.get("/coupons"); setItems(data); };
  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditing(null); setForm(empty); setOpen(true); };
  const openEdit = (c) => { setEditing(c); setForm({
    code: c.code, description: c.description || "", discount_type: c.discount_type || "percent",
    discount_value: c.discount_value, min_order: c.min_order || 0, active: c.active !== false,
  }); setOpen(true); };

  const save = async () => {
    try {
      const data = { ...form, discount_value: Number(form.discount_value), min_order: Number(form.min_order) };
      if (editing) await api.put(`/coupons/${editing.id}`, data);
      else await api.post("/coupons", data);
      toast.success("Cupom salvo");
      setOpen(false); load();
    } catch (e) { toast.error(formatApiError(e)); }
  };

  const remove = async (id) => {
    if (!window.confirm("Excluir cupom?")) return;
    await api.delete(`/coupons/${id}`); load();
  };

  return (
    <div className="space-y-6" data-testid="coupons-page">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-stone-900">Cupons de desconto</h1>
          <p className="mt-2 text-stone-600">Crie códigos promocionais para seus clientes.</p>
        </div>
        <Button onClick={openCreate} className="bg-[#C96D52] hover:bg-[#B35A41]" data-testid="new-coupon-btn">
          <Plus className="h-4 w-4 mr-2" /> Novo cupom
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.length === 0 && <Card className="col-span-full p-12 text-center bg-white border-stone-200 text-stone-500">Nenhum cupom cadastrado.</Card>}
        {items.map((c) => (
          <Card key={c.id} className={`p-5 bg-white border-stone-200 ${!(c.active !== false) ? "opacity-60" : ""}`} data-testid={`coupon-card-${c.id}`}>
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 text-stone-500"><Tag className="h-4 w-4" /><span className="text-xs uppercase tracking-wider font-semibold">Cupom</span></div>
                <div className="font-heading text-2xl font-medium text-stone-900 mt-1 tracking-wider">{c.code}</div>
                <div className="text-sm text-stone-600 mt-1">{c.description || "—"}</div>
              </div>
              <Switch checked={c.active !== false} onCheckedChange={async () => {
                await api.put(`/coupons/${c.id}`, { ...c, active: !(c.active !== false) }); load();
              }} />
            </div>
            <div className="mt-3 text-sm">
              <span className="font-heading text-2xl font-medium text-[#C96D52]">
                {c.discount_type === "percent" ? `${c.discount_value}%` : formatBRL(c.discount_value)}
              </span>
              <span className="text-stone-500 ml-2">de desconto</span>
            </div>
            {c.min_order > 0 && <div className="text-xs text-stone-500 mt-1">Mín. pedido: {formatBRL(c.min_order)}</div>}
            <div className="flex items-center justify-end gap-1 mt-3">
              <button onClick={() => openEdit(c)} className="rounded-md p-2 text-stone-600 hover:bg-stone-100" data-testid={`coupon-edit-${c.id}`}><Pencil className="h-4 w-4" /></button>
              <button onClick={() => remove(c.id)} className="rounded-md p-2 text-red-600 hover:bg-red-50" data-testid={`coupon-delete-${c.id}`}><Trash2 className="h-4 w-4" /></button>
            </div>
          </Card>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent data-testid="coupon-dialog">
          <DialogHeader><DialogTitle className="font-heading text-2xl">{editing ? "Editar cupom" : "Novo cupom"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Código *</Label>
              <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="PROMO10" className="mt-1.5 uppercase tracking-wider" data-testid="coupon-code-input" />
            </div>
            <div>
              <Label>Descrição</Label>
              <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1.5" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Tipo</Label>
                <Select value={form.discount_type} onValueChange={(v) => setForm({ ...form, discount_type: v })}>
                  <SelectTrigger className="mt-1.5" data-testid="coupon-type-select"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percent">Porcentagem (%)</SelectItem>
                    <SelectItem value="fixed">Valor fixo (R$)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Valor</Label>
                <Input type="number" step="0.01" value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: e.target.value })} className="mt-1.5" data-testid="coupon-value-input" />
              </div>
            </div>
            <div>
              <Label>Pedido mínimo (R$)</Label>
              <Input type="number" step="0.01" value={form.min_order} onChange={(e) => setForm({ ...form, min_order: e.target.value })} className="mt-1.5" />
            </div>
            <label className="flex items-center justify-between rounded-md border border-stone-200 p-3 text-sm cursor-pointer">
              <span>Cupom ativo</span>
              <Switch checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} />
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={save} disabled={!form.code} className="bg-[#C96D52] hover:bg-[#B35A41]" data-testid="coupon-save-btn">Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
