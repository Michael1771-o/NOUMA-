import { useState } from "react";
import { api, formatApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Check, Crown } from "lucide-react";
import { toast } from "sonner";

export default function Plan() {
  const { user, refreshUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const current = user?.plan || "free";

  const change = async (plan) => {
    setLoading(true);
    try {
      await api.post("/auth/upgrade-plan", { plan });
      await refreshUser();
      toast.success(plan === "premium" ? "Bem-vindo ao Premium! 🎉" : "Plano alterado para gratuito.");
    } catch (e) {
      toast.error(formatApiError(e));
    } finally {
      setLoading(false);
    }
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
                ) : (
                  <Button
                    onClick={() => change(p.key)}
                    disabled={loading}
                    className={`w-full ${p.highlight ? "bg-[#C96D52] hover:bg-[#B35A41] text-white" : ""}`}
                    variant={p.highlight ? "default" : "outline"}
                    data-testid={`plan-select-${p.key}`}
                  >
                    {p.key === "premium" ? "Fazer upgrade" : "Voltar ao gratuito"}
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
