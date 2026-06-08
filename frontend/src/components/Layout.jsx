import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import {
  LayoutDashboard, Users, CalendarDays, Scissors, ClipboardList, Wallet, Store, Crown, LogOut, Menu, X,
  UtensilsCrossed, ShoppingBag, Tag,
} from "lucide-react";
import { useState, useEffect } from "react";

const barberNav = [
  { to: "/app", label: "Dashboard", icon: LayoutDashboard, end: true, testid: "nav-dashboard" },
  { to: "/app/agenda", label: "Agenda", icon: CalendarDays, testid: "nav-agenda" },
  { to: "/app/clientes", label: "Clientes", icon: Users, testid: "nav-clientes" },
  { to: "/app/servicos", label: "Serviços", icon: Scissors, testid: "nav-servicos" },
  { to: "/app/historico", label: "Histórico", icon: ClipboardList, testid: "nav-historico" },
  { to: "/app/financeiro", label: "Financeiro", icon: Wallet, testid: "nav-financeiro" },
  { to: "/app/negocio", label: "Meu Negócio", icon: Store, testid: "nav-negocio" },
  { to: "/app/plano", label: "Plano", icon: Crown, testid: "nav-plano" },
];

const foodNav = [
  { to: "/app", label: "Dashboard", icon: LayoutDashboard, end: true, testid: "nav-dashboard" },
  { to: "/app/pedidos", label: "Pedidos", icon: ShoppingBag, testid: "nav-pedidos" },
  { to: "/app/cardapio", label: "Cardápio", icon: UtensilsCrossed, testid: "nav-cardapio" },
  { to: "/app/cupons", label: "Cupons", icon: Tag, testid: "nav-cupons" },
  { to: "/app/negocio", label: "Minha Loja", icon: Store, testid: "nav-negocio" },
  { to: "/app/plano", label: "Plano", icon: Crown, testid: "nav-plano" },
];

function trialDaysLeft(user) {
  if (!user?.free_trial_ends_at || user.plan === "premium") return null;
  const ms = new Date(user.free_trial_ends_at).getTime() - Date.now();
  if (ms <= 0) return 0;
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

function SidebarContent({ user, navItems, onNav, onLogout }) {
  const planLabel = user?.plan === "premium" ? "Plano Premium" : "Plano Gratuito";
  const days = trialDaysLeft(user);
  return (
    <div className="flex h-full flex-col">
      <div className="px-6 pt-8 pb-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#C96D52] text-white font-heading text-lg font-semibold">A</div>
          <div>
            <div className="font-heading text-xl font-semibold text-stone-900">AgendaPro</div>
            <div className="text-xs text-stone-500">{planLabel}{days !== null && ` · ${days}d restantes`}</div>
          </div>
        </div>
      </div>
      <nav className="flex-1 px-3 space-y-1">
        {navItems.map(({ to, label, icon: Icon, end, testid }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            data-testid={testid}
            onClick={onNav}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive ? "bg-[#C96D52] text-white" : "text-stone-700 hover:bg-[#F5F3EC]"
              }`
            }
          >
            <Icon className="h-4 w-4" strokeWidth={1.75} />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-stone-200 p-4">
        <div className="mb-3 px-2">
          <div className="text-sm font-medium text-stone-900 truncate">{user?.name}</div>
          <div className="text-xs text-stone-500 truncate">{user?.email}</div>
        </div>
        <button
          data-testid="logout-btn"
          onClick={onLogout}
          className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-stone-700 hover:bg-[#F5F3EC] transition-colors"
        >
          <LogOut className="h-4 w-4" strokeWidth={1.75} />
          Sair
        </button>
      </div>
    </div>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);

  const navItems = user?.business_type === "lanchonete" ? foodNav : barberNav;
  const days = trialDaysLeft(user);
  const expired = user?.business_type === "lanchonete" && days === 0 && user?.plan !== "premium";

  useEffect(() => {
    const theme = user?.business_type === "lanchonete" ? "lanchonete" : "barbearia";
    document.body.setAttribute("data-theme", theme);
    return () => { document.body.removeAttribute("data-theme"); };
  }, [user]);

  const handleLogout = async () => {
    await logout();
    nav("/login");
  };

  return (
    <div className="min-h-screen bg-[#FDFCF8]" data-theme={user?.business_type === "lanchonete" ? "lanchonete" : "barbearia"} data-testid="app-layout">
      {/* Mobile header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between border-b border-stone-200 bg-white px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#C96D52] text-white font-heading font-semibold">A</div>
          <span className="font-heading text-lg font-semibold">AgendaPro</span>
        </div>
        <button
          data-testid="mobile-menu-btn"
          onClick={() => setOpen(!open)}
          className="rounded-md p-2 text-stone-700 hover:bg-stone-100"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile drawer */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-black/30" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 bg-white border-r border-stone-200">
            <SidebarContent user={user} navItems={navItems} onNav={() => setOpen(false)} onLogout={handleLogout} />
          </aside>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 border-r border-stone-200 bg-white flex-col">
        <SidebarContent user={user} navItems={navItems} onNav={() => {}} onLogout={handleLogout} />
      </aside>

      <main className="lg:pl-64">
        {expired && (
          <div className="bg-amber-50 border-b border-amber-200 px-6 py-3 text-sm text-amber-900" data-testid="trial-expired-banner">
            <strong>Período gratuito expirado.</strong> Faça upgrade para o Premium e continue recebendo pedidos.{" "}
            <a href="/app/plano" className="underline font-medium">Ver planos →</a>
          </div>
        )}
        {!expired && days !== null && days <= 3 && (
          <div className="bg-amber-50 border-b border-amber-200 px-6 py-3 text-sm text-amber-900" data-testid="trial-warning-banner">
            Seu período gratuito termina em <strong>{days} dia(s)</strong>. <a href="/app/plano" className="underline font-medium">Fazer upgrade →</a>
          </div>
        )}
        <div className="px-4 py-6 sm:px-6 lg:px-10 lg:py-10 max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
