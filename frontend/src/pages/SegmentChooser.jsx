import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useEffect } from "react";

export default function SegmentChooser() {
  const nav = useNavigate();
  const { user, ready } = useAuth();

  useEffect(() => {
    if (ready && user) nav("/app", { replace: true });
  }, [ready, user, nav]);

  const choose = (type) => {
    sessionStorage.setItem("agendapro_segment", type);
    nav(`/register?type=${type}`);
  };

  return (
    <div className="min-h-screen bg-[#FDFCF8]">
      <div className="max-w-6xl mx-auto px-6 py-12">
        <header className="flex items-center justify-between mb-12">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#C96D52] text-white font-heading text-lg font-semibold">A</div>
            <span className="font-heading text-2xl font-semibold text-stone-900">AgendaPro</span>
          </div>
          <button
            onClick={() => nav("/login")}
            data-testid="header-login-btn"
            className="text-sm font-medium text-stone-700 hover:text-[#C96D52]"
          >
            Já tenho conta →
          </button>
        </header>

        <div className="max-w-2xl mb-12">
          <p className="text-xs uppercase tracking-[0.25em] text-[#C96D52] font-semibold">Plataforma multi-segmento</p>
          <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-medium tracking-tight text-stone-900 mt-3">
            Escolha seu segmento
          </h1>
          <p className="mt-4 text-stone-600 text-lg">
            Um sistema completo para gerenciar seu negócio — do agendamento ao delivery.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
          <button
            onClick={() => choose("barbearia")}
            data-testid="segment-barbearia"
            className="group text-left bg-white border-2 border-stone-200 rounded-xl p-8 hover:border-[#C96D52] hover:shadow-xl transition-all"
          >
            <div className="text-5xl mb-4">✂️</div>
            <h2 className="font-heading text-2xl font-medium text-stone-900">Barbearia</h2>
            <p className="mt-2 text-sm text-stone-600">Salão de beleza · Profissional autônomo</p>
            <ul className="mt-5 space-y-2 text-sm text-stone-700">
              <li>• Agenda inteligente (dia/semana/mês)</li>
              <li>• Cadastro de clientes e serviços</li>
              <li>• Link público para agendamento online</li>
              <li>• Controle financeiro</li>
            </ul>
            <div className="mt-6 text-xs text-stone-500 border-t border-stone-200 pt-3">
              Plano Grátis: até <strong>15 clientes</strong> cadastrados.
            </div>
            <div className="mt-4 inline-flex items-center text-sm font-medium text-[#C96D52] group-hover:gap-2 transition-all">
              Começar grátis →
            </div>
          </button>

          <button
            onClick={() => choose("lanchonete")}
            data-testid="segment-lanchonete"
            className="group text-left bg-stone-900 text-white rounded-xl p-8 hover:shadow-xl transition-all hover:scale-[1.01]"
          >
            <div className="text-5xl mb-4">🍔</div>
            <h2 className="font-heading text-2xl font-medium">Lanchonete · Pizzaria</h2>
            <p className="mt-2 text-sm text-stone-300">Hamburgueria · Açaí · Delivery</p>
            <ul className="mt-5 space-y-2 text-sm text-stone-200">
              <li>• Cardápio digital com fotos</li>
              <li>• Pedidos online em tempo real</li>
              <li>• Cupons e promoções</li>
              <li>• Painel de pedidos tipo kanban</li>
            </ul>
            <div className="mt-6 text-xs text-stone-400 border-t border-stone-700 pt-3">
              <strong className="text-amber-400">7 dias grátis</strong>, sem cartão de crédito.
            </div>
            <div className="mt-4 inline-flex items-center text-sm font-medium text-amber-400 group-hover:gap-2 transition-all">
              Começar trial →
            </div>
          </button>
        </div>

        <footer className="mt-16 text-center text-xs text-stone-400">
          <p>Premium: R$ 29,90/mês — uso ilimitado · link exclusivo · suporte prioritário</p>
        </footer>
      </div>
    </div>
  );
}
