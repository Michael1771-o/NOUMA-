import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Toaster, toast } from "sonner";
import { Plus, Minus, ShoppingCart, X, MapPin, Phone, Clock, Check, MessageCircle, Instagram, Facebook, Star } from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const formatBRL = (n) => (n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const statusLabel = {
  recebido: "Recebido", preparo: "Em preparo", saiu_entrega: "Saiu para entrega", entregue: "Entregue", cancelado: "Cancelado",
};

function ProductCard({ p, qty, onAdd, onSub }) {
  return (
    <Card className="p-3 bg-white border-stone-200 flex gap-3" data-testid={`pub-prod-${p.id}`}>
      {p.photo_url && <img src={p.photo_url} alt="" className="h-20 w-20 rounded-md object-cover flex-shrink-0" />}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1 flex-wrap">
          <div className="font-medium text-stone-900 truncate">{p.name}</div>
          {p.featured && <Star className="h-3 w-3 text-amber-500 fill-amber-500" />}
          {p.is_combo && <span className="bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded text-[10px]">COMBO</span>}
        </div>
        {p.description && <div className="text-xs text-stone-500 line-clamp-2 mt-0.5">{p.description}</div>}
        <div className="mt-1 flex items-center justify-between">
          <div className="font-heading text-base text-[#C96D52]">{formatBRL(p.price)}</div>
          {qty > 0 ? (
            <div className="flex items-center gap-2">
              <button onClick={() => onSub(p)} className="h-7 w-7 rounded-full bg-stone-200 hover:bg-stone-300 flex items-center justify-center" data-testid={`pub-sub-${p.id}`}><Minus className="h-3 w-3" /></button>
              <span className="font-medium text-sm w-5 text-center" data-testid={`pub-qty-${p.id}`}>{qty}</span>
              <button onClick={() => onAdd(p)} className="h-7 w-7 rounded-full bg-[#C96D52] text-white hover:bg-[#B35A41] flex items-center justify-center" data-testid={`pub-add-${p.id}`}><Plus className="h-3 w-3" /></button>
            </div>
          ) : (
            <button onClick={() => onAdd(p)} className="h-7 px-3 rounded-full bg-[#C96D52] text-white hover:bg-[#B35A41] text-xs font-medium" data-testid={`pub-add-${p.id}`}>Adicionar</button>
          )}
        </div>
      </div>
    </Card>
  );
}

export default function PublicStore() {
  const { slug } = useParams();
  const [store, setStore] = useState(null);
  const [error, setError] = useState("");
  const [cart, setCart] = useState({}); // {product_id: qty}
  const [cartOpen, setCartOpen] = useState(false);
  const [checkout, setCheckout] = useState({
    customer_name: "", customer_phone: "", delivery_type: "entrega", address: "", notes: "", payment_method: "Dinheiro",
  });
  const [coupon, setCoupon] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [trackingStatus, setTrackingStatus] = useState(null);

  useEffect(() => {
    axios.get(`${API}/public/loja/${slug}`)
      .then((r) => setStore(r.data))
      .catch((e) => setError(e?.response?.data?.detail || "Loja não encontrada"));
  }, [slug]);

  // poll order status while waiting
  useEffect(() => {
    if (!confirmation?.order_id) return;
    const tick = () => {
      axios.get(`${API}/public/loja/${slug}/order/${confirmation.order_id}`)
        .then((r) => setTrackingStatus(r.data.status))
        .catch(() => {});
    };
    tick();
    const id = setInterval(tick, 8000);
    return () => clearInterval(id);
  }, [confirmation, slug]);

  const productById = useMemo(() => Object.fromEntries((store?.products || []).map((p) => [p.id, p])), [store]);
  const productsByCat = useMemo(() => {
    if (!store) return {};
    const m = {};
    store.products.forEach((p) => {
      const k = p.category_id || "_uncategorized";
      if (!m[k]) m[k] = [];
      m[k].push(p);
    });
    return m;
  }, [store]);

  const add = (p) => setCart((c) => ({ ...c, [p.id]: (c[p.id] || 0) + 1 }));
  const sub = (p) => setCart((c) => {
    const q = (c[p.id] || 0) - 1;
    const nc = { ...c };
    if (q <= 0) delete nc[p.id]; else nc[p.id] = q;
    return nc;
  });

  const cartItems = Object.entries(cart).map(([id, qty]) => ({ p: productById[id], qty })).filter((x) => x.p);
  const subtotal = cartItems.reduce((s, x) => s + x.p.price * x.qty, 0);
  const totalCount = cartItems.reduce((s, x) => s + x.qty, 0);
  const deliveryFee = checkout.delivery_type === "entrega" ? (store?.delivery_fee || 0) : 0;
  const total = subtotal + deliveryFee;

  const placeOrder = async () => {
    if (!checkout.customer_name.trim() || !checkout.customer_phone.trim()) {
      toast.error("Informe nome e telefone");
      return;
    }
    if (checkout.delivery_type === "entrega" && !checkout.address.trim()) {
      toast.error("Informe o endereço de entrega");
      return;
    }
    setSubmitting(true);
    try {
      const items = cartItems.map((x) => ({ product_id: x.p.id, quantity: x.qty, notes: "" }));
      const { data } = await axios.post(`${API}/public/loja/${slug}/order`, {
        ...checkout,
        items,
        coupon_code: coupon,
      });
      setConfirmation(data);
      setTrackingStatus(data.status);
      setCart({});
      setCartOpen(false);
    } catch (e) {
      const d = e?.response?.data?.detail;
      toast.error(typeof d === "string" ? d : "Erro ao realizar pedido");
    } finally { setSubmitting(false); }
  };

  if (error) return (
    <div className="min-h-screen flex items-center justify-center bg-[#FDFCF8] p-6">
      <Card className="p-8 max-w-md text-center">
        <h1 className="font-heading text-2xl text-stone-900">{error}</h1>
      </Card>
    </div>
  );
  if (!store) return <div className="min-h-screen flex items-center justify-center text-stone-500">Carregando…</div>;

  return (
    <div className="min-h-screen bg-[#FDFCF8] pb-24">
      <Toaster position="top-right" richColors />

      <header className="bg-stone-900 text-white">
        <div className="max-w-4xl mx-auto px-6 py-6 flex items-center gap-4">
          <div className="h-16 w-16 rounded-md bg-white/10 flex items-center justify-center overflow-hidden">
            {store.logo_url ? <img src={store.logo_url} alt="" className="h-full w-full object-cover" /> : <span className="font-heading text-3xl">{store.business_name.charAt(0).toUpperCase()}</span>}
          </div>
          <div className="flex-1">
            <h1 className="font-heading text-2xl sm:text-3xl font-medium">{store.business_name}</h1>
            <div className="mt-1 flex flex-wrap gap-3 text-xs text-stone-300">
              {store.address && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{store.address}</span>}
              {store.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{store.phone}</span>}
              {store.prep_time_minutes > 0 && <span className="flex items-center gap-1"><Clock className="h-3 w-3" />~{store.prep_time_minutes}min</span>}
              {store.delivery_fee > 0 && <span>Entrega: {formatBRL(store.delivery_fee)}</span>}
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs">
              {store.instagram && <a href={`https://instagram.com/${store.instagram.replace("@","")}`} target="_blank" rel="noreferrer" className="text-stone-300 hover:text-white"><Instagram className="h-4 w-4" /></a>}
              {store.facebook && <a href={`https://facebook.com/${store.facebook}`} target="_blank" rel="noreferrer" className="text-stone-300 hover:text-white"><Facebook className="h-4 w-4" /></a>}
              {store.whatsapp && <a href={`https://wa.me/${store.whatsapp.replace(/\D/g,"")}`} target="_blank" rel="noreferrer" className="text-green-400 hover:text-green-300"><MessageCircle className="h-4 w-4" /></a>}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        {store.welcome_message && (
          <div className="mb-6 bg-[#F5F3EC] rounded-md p-4 text-sm italic text-stone-700">{store.welcome_message}</div>
        )}

        {confirmation && (
          <Card className="p-6 bg-green-50 border-green-200 mb-6" data-testid="order-confirmation">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-green-600 text-white flex items-center justify-center"><Check className="h-5 w-5" /></div>
              <div>
                <div className="font-heading text-xl font-medium text-green-900">Pedido #{confirmation.order_number?.slice(-5)} recebido!</div>
                <div className="text-sm text-green-800 mt-0.5">Status: <strong data-testid="order-status">{statusLabel[trackingStatus] || "Recebido"}</strong></div>
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-3">
              <span className="text-sm text-stone-600">Total:</span>
              <span className="font-heading text-2xl text-[#C96D52]">{formatBRL(confirmation.total)}</span>
            </div>
            <p className="mt-2 text-xs text-green-800">Tempo estimado: {confirmation.prep_time_minutes} minutos. Esta página atualiza o status automaticamente.</p>
            {confirmation.business_whatsapp && (
              <a href={`https://wa.me/${confirmation.business_whatsapp.replace(/\D/g,"")}?text=${encodeURIComponent(`Pedido #${confirmation.order_number?.slice(-5)} - tudo bem com meu pedido?`)}`} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1 text-green-700 hover:text-green-800 text-sm font-medium" data-testid="confirmation-wa-btn">
                <MessageCircle className="h-4 w-4" /> Falar com a loja no WhatsApp
              </a>
            )}
          </Card>
        )}

        {/* Categories + products */}
        {(store.categories || []).filter(c => c.active !== false).map((c) => {
          const list = (productsByCat[c.id] || []);
          if (list.length === 0) return null;
          return (
            <section key={c.id} className="mb-8" data-testid={`pub-cat-${c.id}`}>
              <h2 className="font-heading text-xl font-medium text-stone-900 mb-3">{c.name}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {list.map((p) => <ProductCard key={p.id} p={p} qty={cart[p.id] || 0} onAdd={add} onSub={sub} />)}
              </div>
            </section>
          );
        })}

        {/* Uncategorized */}
        {(productsByCat._uncategorized || []).length > 0 && (
          <section className="mb-8">
            <h2 className="font-heading text-xl font-medium text-stone-900 mb-3">Outros</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {productsByCat._uncategorized.map((p) => <ProductCard key={p.id} p={p} qty={cart[p.id] || 0} onAdd={add} onSub={sub} />)}
            </div>
          </section>
        )}

        {store.products.length === 0 && (
          <Card className="p-8 text-center text-stone-500">Cardápio em breve!</Card>
        )}
      </main>

      {/* Sticky cart button */}
      {totalCount > 0 && !cartOpen && (
        <button
          onClick={() => setCartOpen(true)}
          data-testid="open-cart-btn"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-[#C96D52] hover:bg-[#B35A41] text-white rounded-full px-6 py-3 flex items-center gap-3 shadow-lg z-40"
        >
          <ShoppingCart className="h-5 w-5" />
          <span className="font-medium">{totalCount} item(ns)</span>
          <span className="bg-white/20 rounded-full px-3 py-0.5 text-sm">{formatBRL(total)}</span>
        </button>
      )}

      {/* Cart Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end" data-testid="cart-drawer">
          <div className="absolute inset-0 bg-black/40" onClick={() => setCartOpen(false)} />
          <aside className="relative w-full max-w-md bg-white h-full overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-stone-200 px-5 py-4 flex items-center justify-between">
              <h3 className="font-heading text-xl font-medium">Seu pedido</h3>
              <button onClick={() => setCartOpen(false)} className="rounded-md p-1.5 hover:bg-stone-100"><X className="h-5 w-5" /></button>
            </div>
            <div className="p-5 space-y-4">
              {cartItems.map((x) => (
                <div key={x.p.id} className="flex items-center gap-3 border-b border-stone-100 pb-3">
                  <div className="flex-1">
                    <div className="font-medium text-sm">{x.p.name}</div>
                    <div className="text-xs text-[#C96D52] font-medium">{formatBRL(x.p.price)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => sub(x.p)} className="h-7 w-7 rounded-full bg-stone-200 hover:bg-stone-300 flex items-center justify-center"><Minus className="h-3 w-3" /></button>
                    <span className="text-sm w-5 text-center">{x.qty}</span>
                    <button onClick={() => add(x.p)} className="h-7 w-7 rounded-full bg-[#C96D52] text-white hover:bg-[#B35A41] flex items-center justify-center"><Plus className="h-3 w-3" /></button>
                  </div>
                  <div className="font-medium text-sm w-20 text-right">{formatBRL(x.p.price * x.qty)}</div>
                </div>
              ))}
              {cartItems.length === 0 && <p className="text-stone-500 text-sm">Carrinho vazio.</p>}

              {cartItems.length > 0 && (
                <>
                  <div className="space-y-3 pt-2">
                    <div>
                      <Label>Como deseja receber?</Label>
                      <div className="mt-1.5 grid grid-cols-2 gap-2">
                        <button
                          onClick={() => setCheckout({ ...checkout, delivery_type: "entrega" })}
                          className={`px-3 py-2 rounded-md border text-sm ${checkout.delivery_type === "entrega" ? "bg-[#C96D52] text-white border-[#C96D52]" : "bg-white border-stone-300"}`}
                          data-testid="checkout-entrega"
                        >Entrega</button>
                        <button
                          onClick={() => setCheckout({ ...checkout, delivery_type: "retirada" })}
                          className={`px-3 py-2 rounded-md border text-sm ${checkout.delivery_type === "retirada" ? "bg-[#C96D52] text-white border-[#C96D52]" : "bg-white border-stone-300"}`}
                          data-testid="checkout-retirada"
                        >Retirar no local</button>
                      </div>
                    </div>
                    <div>
                      <Label>Nome *</Label>
                      <Input value={checkout.customer_name} onChange={(e) => setCheckout({ ...checkout, customer_name: e.target.value })} className="mt-1.5" data-testid="checkout-name" />
                    </div>
                    <div>
                      <Label>WhatsApp / Telefone *</Label>
                      <Input value={checkout.customer_phone} onChange={(e) => setCheckout({ ...checkout, customer_phone: e.target.value })} className="mt-1.5" data-testid="checkout-phone" />
                    </div>
                    {checkout.delivery_type === "entrega" && (
                      <div>
                        <Label>Endereço *</Label>
                        <Textarea rows={2} value={checkout.address} onChange={(e) => setCheckout({ ...checkout, address: e.target.value })} className="mt-1.5" data-testid="checkout-address" />
                      </div>
                    )}
                    <div>
                      <Label>Forma de pagamento</Label>
                      <Input value={checkout.payment_method} onChange={(e) => setCheckout({ ...checkout, payment_method: e.target.value })} placeholder="Dinheiro / Pix / Cartão" className="mt-1.5" />
                    </div>
                    <div>
                      <Label>Cupom (opcional)</Label>
                      <Input value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} placeholder="PROMO10" className="mt-1.5 uppercase tracking-wider" data-testid="checkout-coupon" />
                    </div>
                    <div>
                      <Label>Observação</Label>
                      <Textarea rows={2} value={checkout.notes} onChange={(e) => setCheckout({ ...checkout, notes: e.target.value })} className="mt-1.5" />
                    </div>
                  </div>

                  <div className="bg-[#F5F3EC] rounded-md p-3 text-sm space-y-1">
                    <div className="flex justify-between"><span>Subtotal</span><span>{formatBRL(subtotal)}</span></div>
                    {deliveryFee > 0 && <div className="flex justify-between"><span>Entrega</span><span>{formatBRL(deliveryFee)}</span></div>}
                    <div className="flex justify-between font-heading text-lg font-medium text-[#C96D52] pt-1 border-t border-stone-300"><span>Total</span><span>{formatBRL(total)}</span></div>
                  </div>

                  <Button onClick={placeOrder} disabled={submitting} className="w-full bg-[#C96D52] hover:bg-[#B35A41]" data-testid="checkout-submit-btn">
                    {submitting ? "Enviando…" : "Finalizar pedido"}
                  </Button>
                </>
              )}
            </div>
          </aside>
        </div>
      )}

      <footer className="mt-8 text-center text-xs text-stone-400 pb-6">
        Powered by <span className="font-heading font-medium">AgendaPro</span>
      </footer>
    </div>
  );
}
