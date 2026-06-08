import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import SegmentChooser from "@/pages/SegmentChooser";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import ForgotPassword from "@/pages/ForgotPassword";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import Clients from "@/pages/Clients";
import Calendar from "@/pages/Calendar";
import Services from "@/pages/Services";
import History from "@/pages/History";
import Financial from "@/pages/Financial";
import Business from "@/pages/Business";
import Plan from "@/pages/Plan";
import PublicBooking from "@/pages/PublicBooking";
import StoreDashboard from "@/pages/lanchonete/StoreDashboard";
import Menu from "@/pages/lanchonete/Menu";
import Orders from "@/pages/lanchonete/Orders";
import Coupons from "@/pages/lanchonete/Coupons";
import StoreProfile from "@/pages/lanchonete/StoreProfile";
import PublicStore from "@/pages/lanchonete/PublicStore";
import { Toaster } from "sonner";

const Protected = ({ children }) => {
  const { user, ready } = useAuth();
  if (!ready) return <div className="flex h-screen items-center justify-center text-stone-500">Carregando…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

const PublicOnly = ({ children }) => {
  const { user, ready } = useAuth();
  if (!ready) return null;
  if (user) return <Navigate to="/app" replace />;
  return children;
};

function AppHome() {
  const { user } = useAuth();
  if (user?.business_type === "lanchonete") return <StoreDashboard />;
  return <Dashboard />;
}

function BusinessRoute() {
  const { user } = useAuth();
  if (user?.business_type === "lanchonete") return <StoreProfile />;
  return <Business />;
}

function App() {
  return (
    <div className="App">
      <AuthProvider>
        <BrowserRouter>
          <Toaster position="top-right" richColors />
          <Routes>
            <Route path="/escolher" element={<SegmentChooser />} />
            <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
            <Route path="/register" element={<PublicOnly><Register /></PublicOnly>} />
            <Route path="/forgot-password" element={<PublicOnly><ForgotPassword /></PublicOnly>} />
            <Route path="/p/:slug" element={<PublicBooking />} />
            <Route path="/loja/:slug" element={<PublicStore />} />

            <Route path="/app" element={<Protected><Layout /></Protected>}>
              <Route index element={<AppHome />} />
              <Route path="clientes" element={<Clients />} />
              <Route path="agenda" element={<Calendar />} />
              <Route path="servicos" element={<Services />} />
              <Route path="historico" element={<History />} />
              <Route path="financeiro" element={<Financial />} />
              <Route path="negocio" element={<BusinessRoute />} />
              <Route path="plano" element={<Plan />} />
              <Route path="pedidos" element={<Orders />} />
              <Route path="cardapio" element={<Menu />} />
              <Route path="cupons" element={<Coupons />} />
            </Route>

            <Route path="/" element={<Navigate to="/escolher" replace />} />
            <Route path="*" element={<Navigate to="/escolher" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </div>
  );
}

export default App;
