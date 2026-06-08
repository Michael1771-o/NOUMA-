import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { api, formatApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Check, Crown, ShieldCheck, AlertTriangle, Clock } from "lucide-react";
import { toast } from "sonner";

export default function Plan() {
  const { user, refreshUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [params, setParams] = useSearchParams();
  const current = user?.plan || "free";

  const paymentStatusParam = params.get("payment");
  const pidParam = params.get("pid");
  const [returnStatus, setReturnStatus] = useState(null); // approved | rejected | pending | null

  // When user comes back from Mercado Pago, sync the payment status
  useEffect(() => {
    if (!paymentStatusParam || !pidParam) return;
    (async () => {
      try {
        const { data } = await api.post(`/payments/${pidParam}/sync`);
        setReturnStatus(data.status || paymentStatusParam);
        if (data.status === "approved") {
          toast.success("Pagamento aprovado! Bem-vindo ao Premium 🎉");
          await refreshUser();
        } else if (data.status === "rejected") {
          toast.error("Pagamento recusado. Tente outro método.");
        } else {
          toast.info("Pagamento pendente. Aguarde a confirmação.");
        }
      } catch {
        setReturnStatus(paymentStatusParam);
      } finally {
        // limpar query params
        params.delete("payment");
        params.delete("pid");
        setParams(params, { replace: true });
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentStatusParam, pidParam]);

  const startCheckout = async () => {
    setLoading(true);
    try {
      const { data } = await api.post("/payments/preference", { plan: "premium" });
      if (data?.init_point) {
        window.location.href = data.init_point;
      } else {
        toast.error("Não foi possível gerar o link de pagamento.");
      }
    } catch (e) {
      toast.error(formatApiError(e));
    } finally {
      setLoading(false);
    }
  };

  const downgrade = async () => {
    if (!window.confirm("Voltar ao plano gratuito?")) return;
    setLoading(true);
    try {
      await api.post("/auth/upgrade-plan", { plan: "free" });
      await refreshUser();
      toast.success("Você voltou ao plano gratuito.");
    } catch (e) { toast.error(formatApiError(e)); }
    finally { setLoading(false); }
  };

  const plans = [
    {
      key: "free",
      name: "Gratuito",
      price: "R$ 0",
      features: user?.business_type === "lanchonete" ? [
        "7 dias de trial",
        "Cardápio digital",
        "Pedidos online",
        "Painel completo",
        "Após o período, exige upgrade",
      ] : [
        "Até 15 clientes cadastrados",
        "Agenda completa",
        "Serviços e histórico",
        "Relatório financeiro",
        "Integração WhatsApp",
      ],
    },
    {
      key: "premium",
      name: "Premium",
      price: "R$ 29,90",
      period: "/mês",
      features: [
        "Uso ilimitado",
        "Link exclusivo personalizado",
        "Painel completo",
        "Relatórios avançados",
        "Estatísticas detalhadas",
        "Suporte prioritário",
      ],
      highlight: true,
    },
  ];

  return (
    <div className="space-y-6" data-testid="plan-page">
      <div>
        <h1 className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-stone-900">Plano</h1>
        <p className="mt-2 text-stone-600">Escolha o plano ideal para seu negócio.</p>
      </div>

      {returnStatus === "approved" && (
        <Card className="p-4 bg-green-50 border-green-200 flex items-start gap-3" data-testid="payment-success-banner">
          <ShieldCheck className="h-5 w-5 text-green-600 mt-0.5" />
          <div>
            <div className="font-medium text-green-900">Pagamento aprovado!</div>
            <div className="text-sm text-green-800">Seu plano foi atualizado para Premium.</div>
          </div>
        </Card>
      )}
      {returnStatus === "rejected" && (
        <Card className="p-4 bg-red-50 border-red-200 flex items-start gap-3" data-testid="payment-failure-banner">
          <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5" />
          <div>
            <div className="font-medium text-red-900">Pagamento recusado</div>
            <div className="text-sm text-red-800">Tente novamente ou use outro método de pagamento.</div>
          </div>
        </Card>
      )}
      {returnStatus === "pending" && (
        <Card className="p-4 bg-amber-50 border-amber-200 flex items-start gap-3" data-testid="payment-pending-banner">
          <Clock className="h-5 w-5 text-amber-600 mt-0.5" />
          <div>
            <div className="font-medium text-amber-900">Pagamento pendente</div>
            <div className="text-sm text-amber-800">Estamos aguardando a confirmação. Você receberá a atualização em instantes.</div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
        {plans.map((p) => {
          const isCurrent = current === p.key;
          return (
            <Card
              key={p.key}
              className={`p-8 ${p.highlight ? "bg-stone-900 text-white border-stone-900" : "bg-white border-stone-200"}`}
              data-testid={`plan-card-${p.key}`}
            >
              <div className="flex items-center justify-between">
                <div className={`text-xs uppercase tracking-[0.2em] font-semibold ${p.highlight ? "text-stone-300" : "text-stone-500"}`}>
                  {p.name}
                </div>
                {p.highlight && <Crown className="h-5 w-5 text-amber-400" />}
              </div>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="font-heading text-4xl font-medium">{p.price}</span>
                {p.period && <span className={p.highlight ? "text-stone-300" : "text-stone-500"}>{p.period}</span>}
              </div>
              <ul className="mt-6 space-y-3">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <Check className={`h-4 w-4 mt-0.5 ${p.highlight ? "text-amber-400" : "text-[#C96D52]"}`} />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                {isCurrent ? (
                  <Button disabled className="w-full" variant={p.highlight ? "secondary" : "outline"} data-testid={`plan-current-${p.key}`}>
                    Plano atual
                  </Button>
                ) : p.key === "premium" ? (
                  <Button
                    onClick={startCheckout}
                    disabled={loading}
                    className="w-full bg-[#C96D52] hover:bg-[#B35A41] text-white"
                    data-testid="plan-select-premium"
                  >
                    {loading ? "Gerando link..." : "Pagar com Mercado Pago"}
                  </Button>
                ) : (
                  <Button
                    onClick={downgrade}
                    disabled={loading}
                    className="w-full"
                    variant="outline"
                    data-testid="plan-select-free"
                  >
                    Voltar ao gratuito
                  </Button>
                )}
              </div>
              {p.key === "premium" && !isCurrent && (
                <p className="mt-3 text-center text-xs text-stone-400">
                  Pagamento seguro · Sandbox de teste · Cartão, Pix ou Boleto
                </p>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
