import { useEffect, useState } from "react";
import { api, formatBRL } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Phone, MapPin, Clock, MessageCircle } from "lucide-react";

const statuses = [
  { key: "recebido", label: "Recebido", color: "bg-blue-50 border-blue-200 text-blue-800" },
  { key: "preparo", label: "Em preparo", color: "bg-amber-50 border-amber-200 text-amber-800" },
  { key: "saiu_entrega", label: "Saiu p/ entrega", color: "bg-violet-50 border-violet-200 text-violet-800" },
  { key: "entregue", label: "Entregue", color: "bg-green-50 border-green-200 text-green-800" },
  { key: "cancelado", label: "Cancelado", color: "bg-red-50 border-red-200 text-red-800" },
];
const nextStatus = { recebido: "preparo", preparo: "saiu_entrega", saiu_entrega: "entregue" };

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [detail, setDetail] = useState(null);

  const load = async () => {
    try {
      const { data } = await api.get("/orders");
      setOrders(data);
    } catch (e) { /* ignore */ }
  };

  useEffect(() => {
    load();
    const id = setInterval(load, 6000);
    return () => clearInterval(id);
  }, []);

  const changeStatus = async (oid, status) => {
    await api.patch(`/orders/${oid}/status`, { status });
    toast.success("Status atualizado");
    load();
    if (detail?.id === oid) setDetail({ ...detail, status });
  };

  const grouped = statuses.reduce((acc, s) => { acc[s.key] = orders.filter((o) => o.status === s.key); return acc; }, {});

  return (
    <div className="space-y-6" data-testid="orders-page">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-stone-900">Pedidos</h1>
          <p className="mt-2 text-stone-600">Atualiza automaticamente a cada 6 segundos.</p>
        </div>
        <div className="text-sm text-stone-500">{orders.length} pedido(s) no total</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
        {statuses.map((s) => (
          <div key={s.key} className="space-y-3">
            <div className={`px-3 py-2 rounded-md border text-sm font-semibold ${s.color}`} data-testid={`column-${s.key}`}>
              {s.label} · {grouped[s.key].length}
            </div>
            {grouped[s.key].map((o) => (
              <Card key={o.id} className="p-3 bg-white border-stone-200 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setDetail(o)} data-testid={`order-card-${o.id}`}>
                <div className="flex items-start justify-between">
                  <div className="font-heading text-sm font-semibold text-stone-900">#{o.order_number?.slice(-5)}</div>
                  <div className="text-xs text-stone-500">{new Date(o.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</div>
                </div>
                <div className="mt-1 text-sm font-medium text-stone-900 truncate">{o.customer_name}</div>
                <div className="text-xs text-stone-500 capitalize">{o.delivery_type}</div>
                <div className="mt-2 text-xs text-stone-600">{o.items?.length || 0} item(ns)</div>
                <div className="mt-2 font-heading text-base font-medium text-[#C96D52]">{formatBRL(o.total)}</div>
              </Card>
            ))}
            {grouped[s.key].length === 0 && <div className="text-xs text-stone-400 italic px-2">Sem pedidos</div>}
          </div>
        ))}
      </div>

      <Dialog open={!!detail} onOpenChange={(v) => !v && setDetail(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto" data-testid="order-detail-dialog">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle className="font-heading text-2xl">Pedido #{detail.order_number?.slice(-5)}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  {statuses.map((s) => (
                    <button
                      key={s.key}
                      onClick={() => changeStatus(detail.id, s.key)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${detail.status === s.key ? s.color + " ring-2 ring-offset-1 ring-stone-300" : "bg-white border-stone-200 text-stone-600 hover:bg-stone-50"}`}
                      data-testid={`set-status-${s.key}`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>

                <div className="bg-[#F5F3EC] rounded-md p-4 text-sm">
                  <div className="font-medium text-stone-900">{detail.customer_name}</div>
                  <div className="mt-2 space-y-1 text-stone-600">
                    <div className="flex items-center gap-2"><Phone className="h-3.5 w-3.5" /> {detail.customer_phone}</div>
                    {detail.delivery_type === "entrega" && (
                      <div className="flex items-start gap-2"><MapPin className="h-3.5 w-3.5 mt-0.5" /> {detail.address || "—"}</div>
                    )}
                    <div className="flex items-center gap-2"><Clock className="h-3.5 w-3.5" /> {new Date(detail.created_at).toLocaleString("pt-BR")}</div>
                  </div>
                  {detail.customer_phone && (
                    <a
                      href={`https://wa.me/${detail.customer_phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Olá ${detail.customer_name}, atualizamos seu pedido #${detail.order_number?.slice(-5)}!`)}`}
                      target="_blank" rel="noreferrer"
                      className="mt-3 inline-flex items-center gap-1 text-green-600 hover:text-green-700 text-sm font-medium"
                      data-testid="order-wa-link"
                    >
                      <MessageCircle className="h-4 w-4" /> Enviar atualização no WhatsApp
                    </a>
                  )}
                </div>

                <div>
                  <div className="text-xs uppercase tracking-wider text-stone-500 font-semibold mb-2">Itens</div>
                  {(detail.items || []).map((it, idx) => (
                    <div key={idx} className="flex justify-between border-b border-stone-100 py-2 text-sm">
                      <div>
                        <div className="font-medium">{it.quantity}× {it.product_name}</div>
                        {it.notes && <div className="text-xs text-stone-500 italic">&ldquo;{it.notes}&rdquo;</div>}
                      </div>
                      <div className="text-stone-700">{formatBRL(it.price * it.quantity)}</div>
                    </div>
                  ))}
                </div>

                <div className="bg-stone-50 rounded-md p-3 text-sm space-y-1">
                  <div className="flex justify-between"><span>Subtotal</span><span>{formatBRL(detail.subtotal)}</span></div>
                  {detail.discount > 0 && <div className="flex justify-between text-green-700"><span>Desconto {detail.coupon ? `(${detail.coupon})` : ""}</span><span>- {formatBRL(detail.discount)}</span></div>}
                  {detail.delivery_fee > 0 && <div className="flex justify-between"><span>Entrega</span><span>{formatBRL(detail.delivery_fee)}</span></div>}
                  <div className="flex justify-between font-heading text-lg font-medium text-[#C96D52] pt-2 border-t border-stone-200"><span>Total</span><span>{formatBRL(detail.total)}</span></div>
                </div>

                {detail.notes && (
                  <div className="bg-amber-50 border border-amber-200 rounded-md p-3 text-sm">
                    <strong>Observação:</strong> {detail.notes}
                  </div>
                )}

                {nextStatus[detail.status] && (
                  <Button onClick={() => changeStatus(detail.id, nextStatus[detail.status])} className="w-full bg-[#C96D52] hover:bg-[#B35A41]" data-testid="advance-status-btn">
                    Avançar para: {statuses.find(s => s.key === nextStatus[detail.status])?.label}
                  </Button>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
