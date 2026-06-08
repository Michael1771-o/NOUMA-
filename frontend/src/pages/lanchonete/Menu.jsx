import { useEffect, useState } from "react";
import { api, formatApiError, formatBRL } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Star } from "lucide-react";

const emptyProduct = { name: "", description: "", price: 0, category_id: "", photo_url: "", is_combo: false, featured: false, active: true };
const emptyCategory = { name: "", sort_order: 0, active: true };

export default function Menu() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [pOpen, setPOpen] = useState(false);
  const [cOpen, setCOpen] = useState(false);
  const [editingP, setEditingP] = useState(null);
  const [editingC, setEditingC] = useState(null);
  const [pForm, setPForm] = useState(emptyProduct);
  const [cForm, setCForm] = useState(emptyCategory);

  const loadAll = async () => {
    const [c, p] = await Promise.all([
      api.get("/menu/categories"),
      api.get("/menu/products"),
    ]);
    setCategories(c.data);
    setProducts(p.data);
  };
  useEffect(() => { loadAll(); }, []);

  // category handlers
  const openCreateCat = () => { setEditingC(null); setCForm(emptyCategory); setCOpen(true); };
  const openEditCat = (c) => { setEditingC(c); setCForm({ name: c.name, sort_order: c.sort_order || 0, active: c.active !== false }); setCOpen(true); };
  const saveCat = async () => {
    try {
      const data = { ...cForm, sort_order: Number(cForm.sort_order) };
      if (editingC) await api.put(`/menu/categories/${editingC.id}`, data);
      else await api.post("/menu/categories", data);
      toast.success("Categoria salva");
      setCOpen(false); loadAll();
    } catch (e) { toast.error(formatApiError(e)); }
  };
  const delCat = async (id) => {
    if (!window.confirm("Excluir categoria?")) return;
    await api.delete(`/menu/categories/${id}`); loadAll();
  };

  // product handlers
  const openCreateProd = () => { setEditingP(null); setPForm(emptyProduct); setPOpen(true); };
  const openEditProd = (p) => {
    setEditingP(p);
    setPForm({
      name: p.name, description: p.description || "", price: p.price, category_id: p.category_id || "",
      photo_url: p.photo_url || "", is_combo: !!p.is_combo, featured: !!p.featured, active: p.active !== false,
    });
    setPOpen(true);
  };
  const saveProd = async () => {
    try {
      const payload = { ...pForm, price: Number(pForm.price), category_id: pForm.category_id || null };
      if (editingP) await api.put(`/menu/products/${editingP.id}`, payload);
      else await api.post("/menu/products", payload);
      toast.success("Produto salvo");
      setPOpen(false); loadAll();
    } catch (e) { toast.error(formatApiError(e)); }
  };
  const toggleProdActive = async (p) => {
    await api.put(`/menu/products/${p.id}`, {
      name: p.name, description: p.description || "", price: p.price, category_id: p.category_id || null,
      photo_url: p.photo_url || "", is_combo: !!p.is_combo, featured: !!p.featured, active: !(p.active !== false),
    });
    loadAll();
  };
  const delProd = async (id) => {
    if (!window.confirm("Excluir produto?")) return;
    await api.delete(`/menu/products/${id}`); loadAll();
  };

  const catName = (id) => categories.find(c => c.id === id)?.name || "—";

  return (
    <div className="space-y-6" data-testid="menu-page">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-stone-900">Cardápio</h1>
          <p className="mt-2 text-stone-600">Gerencie categorias e produtos da sua loja.</p>
        </div>
      </div>

      <Tabs defaultValue="products">
        <TabsList>
          <TabsTrigger value="products" data-testid="tab-products">Produtos</TabsTrigger>
          <TabsTrigger value="categories" data-testid="tab-categories">Categorias</TabsTrigger>
        </TabsList>

        <TabsContent value="products" className="mt-6">
          <div className="flex justify-end mb-4">
            <Button onClick={openCreateProd} className="bg-[#C96D52] hover:bg-[#B35A41]" data-testid="new-product-btn">
              <Plus className="h-4 w-4 mr-2" /> Novo produto
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.length === 0 && (
              <Card className="col-span-full p-12 text-center bg-white border-stone-200">
                <p className="text-stone-500">Nenhum produto cadastrado.</p>
              </Card>
            )}
            {products.map((p) => {
              const isActive = p.active !== false;
              return (
                <Card key={p.id} className={`p-5 bg-white border-stone-200 ${!isActive ? "opacity-60" : ""}`} data-testid={`product-card-${p.id}`}>
                  {p.photo_url && <img src={p.photo_url} alt="" className="h-32 w-full object-cover rounded-md mb-3" />}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-stone-500 font-semibold">
                        {catName(p.category_id)}
                        {p.featured && <Star className="h-3 w-3 text-amber-500 fill-amber-500" />}
                        {p.is_combo && <span className="bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded text-[10px]">COMBO</span>}
                      </div>
                      <div className="font-heading text-lg font-medium text-stone-900 mt-1">{p.name}</div>
                    </div>
                    <Switch checked={isActive} onCheckedChange={() => toggleProdActive(p)} data-testid={`product-active-${p.id}`} />
                  </div>
                  {p.description && <p className="text-sm text-stone-600 mt-1 line-clamp-2">{p.description}</p>}
                  <div className="mt-3 font-heading text-2xl font-medium text-[#C96D52]">{formatBRL(p.price)}</div>
                  <div className="flex items-center justify-end gap-1 mt-3">
                    <button onClick={() => openEditProd(p)} className="rounded-md p-2 text-stone-600 hover:bg-stone-100" data-testid={`product-edit-${p.id}`}>
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button onClick={() => delProd(p.id)} className="rounded-md p-2 text-red-600 hover:bg-red-50" data-testid={`product-delete-${p.id}`}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="categories" className="mt-6">
          <div className="flex justify-end mb-4">
            <Button onClick={openCreateCat} className="bg-[#C96D52] hover:bg-[#B35A41]" data-testid="new-category-btn">
              <Plus className="h-4 w-4 mr-2" /> Nova categoria
            </Button>
          </div>
          <Card className="bg-white border-stone-200">
            {categories.length === 0 && <p className="p-8 text-center text-stone-500">Nenhuma categoria.</p>}
            {categories.map((c) => (
              <div key={c.id} className="flex items-center justify-between p-4 border-b border-stone-200 last:border-b-0" data-testid={`category-row-${c.id}`}>
                <div>
                  <div className="font-medium text-stone-900">{c.name}</div>
                  <div className="text-xs text-stone-500">Ordem: {c.sort_order} · {c.active !== false ? "Ativa" : "Inativa"}</div>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => openEditCat(c)} className="rounded-md p-2 text-stone-600 hover:bg-stone-100"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => delCat(c.id)} className="rounded-md p-2 text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            ))}
          </Card>
        </TabsContent>
      </Tabs>

      {/* Product Dialog */}
      <Dialog open={pOpen} onOpenChange={setPOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto" data-testid="product-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl">{editingP ? "Editar produto" : "Novo produto"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nome *</Label>
              <Input value={pForm.name} onChange={(e) => setPForm({ ...pForm, name: e.target.value })} className="mt-1.5" data-testid="product-name-input" />
            </div>
            <div>
              <Label>Descrição</Label>
              <Textarea rows={2} value={pForm.description} onChange={(e) => setPForm({ ...pForm, description: e.target.value })} className="mt-1.5" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Preço (R$) *</Label>
                <Input type="number" step="0.01" value={pForm.price} onChange={(e) => setPForm({ ...pForm, price: e.target.value })} className="mt-1.5" data-testid="product-price-input" />
              </div>
              <div>
                <Label>Categoria</Label>
                <Select value={pForm.category_id || "none"} onValueChange={(v) => setPForm({ ...pForm, category_id: v === "none" ? "" : v })}>
                  <SelectTrigger className="mt-1.5" data-testid="product-category-select"><SelectValue placeholder="Sem categoria" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sem categoria</SelectItem>
                    {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>URL da foto</Label>
              <Input value={pForm.photo_url} onChange={(e) => setPForm({ ...pForm, photo_url: e.target.value })} placeholder="https://..." className="mt-1.5" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <label className="flex items-center justify-between rounded-md border border-stone-200 p-3 text-sm cursor-pointer">
                <span>Destaque</span>
                <Switch checked={pForm.featured} onCheckedChange={(v) => setPForm({ ...pForm, featured: v })} data-testid="product-featured" />
              </label>
              <label className="flex items-center justify-between rounded-md border border-stone-200 p-3 text-sm cursor-pointer">
                <span>Combo</span>
                <Switch checked={pForm.is_combo} onCheckedChange={(v) => setPForm({ ...pForm, is_combo: v })} data-testid="product-combo" />
              </label>
              <label className="flex items-center justify-between rounded-md border border-stone-200 p-3 text-sm cursor-pointer">
                <span>Ativo</span>
                <Switch checked={pForm.active} onCheckedChange={(v) => setPForm({ ...pForm, active: v })} data-testid="product-active-switch" />
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPOpen(false)}>Cancelar</Button>
            <Button onClick={saveProd} disabled={!pForm.name} className="bg-[#C96D52] hover:bg-[#B35A41]" data-testid="product-save-btn">Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Category Dialog */}
      <Dialog open={cOpen} onOpenChange={setCOpen}>
        <DialogContent data-testid="category-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl">{editingC ? "Editar categoria" : "Nova categoria"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nome *</Label>
              <Input value={cForm.name} onChange={(e) => setCForm({ ...cForm, name: e.target.value })} className="mt-1.5" data-testid="category-name-input" />
            </div>
            <div>
              <Label>Ordem de exibição</Label>
              <Input type="number" value={cForm.sort_order} onChange={(e) => setCForm({ ...cForm, sort_order: e.target.value })} className="mt-1.5" />
            </div>
            <label className="flex items-center justify-between rounded-md border border-stone-200 p-3 text-sm cursor-pointer">
              <span>Ativa</span>
              <Switch checked={cForm.active} onCheckedChange={(v) => setCForm({ ...cForm, active: v })} />
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCOpen(false)}>Cancelar</Button>
            <Button onClick={saveCat} disabled={!cForm.name} className="bg-[#C96D52] hover:bg-[#B35A41]" data-testid="category-save-btn">Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
