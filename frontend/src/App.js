import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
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
  if (user) return <Navigate to="/" replace />;
  return children;
};

function App() {
  return (
    <div className="App">
      <AuthProvider>
        <BrowserRouter>
          <Toaster position="top-right" richColors />
          <Routes>
            <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
            <Route path="/register" element={<PublicOnly><Register /></PublicOnly>} />
            <Route path="/forgot-password" element={<PublicOnly><ForgotPassword /></PublicOnly>} />
            <Route path="/p/:slug" element={<PublicBooking />} />
            <Route path="/" element={<Protected><Layout /></Protected>}>
              <Route index element={<Dashboard />} />
              <Route path="clientes" element={<Clients />} />
              <Route path="agenda" element={<Calendar />} />
              <Route path="servicos" element={<Services />} />
              <Route path="historico" element={<History />} />
              <Route path="financeiro" element={<Financial />} />
              <Route path="negocio" element={<Business />} />
              <Route path="plano" element={<Plan />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </div>
  );
}

export default App;
