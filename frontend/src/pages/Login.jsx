import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import { ChevronLeft } from "lucide-react";

export default function Login() {
  const { login, register } = useAuth();
  const nav = useNavigate();
  const [tab, setTab] = useState("login");

  // login form
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loadingLogin, setLoadingLogin] = useState(false);

  // register flow
  const [segment, setSegment] = useState(null); // null | 'barbearia' | 'lanchonete'
  const [regForm, setRegForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [loadingReg, setLoadingReg] = useState(false);

  const submitLogin = async (e) => {
    e.preventDefault();
    setLoadingLogin(true);
    const r = await login(email, password);
    setLoadingLogin(false);
    if (r.ok) { toast.success("Bem-vindo de volta!"); nav("/app"); }
    else toast.error(r.error);
  };

  const submitRegister = async (e) => {
    e.preventDefault();
    setLoadingReg(true);
    const r = await register({ ...regForm, business_type: segment });
    setLoadingReg(false);
    if (r.ok) { toast.success("Conta criada!"); nav("/app"); }
    else toast.error(r.error);
  };

  const onRegChange = (e) => setRegForm({ ...regForm, [e.target.name]: e.target.value });

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left visual (hidden on mobile) */}
      <div className="hidden lg:block relative">
        <img
          src="https://images.unsplash.com/photo-1759134198561-e2041049419c?crop=entropy&cs=srgb&fm=jpg&w=1600&q=80"
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-stone-900/80 via-stone-900/40 to-transparent" />
        <div className="absolute bottom-12 left-12 right-12 text-white">
          <div className="font-heading text-4xl font-medium leading-tight max-w-md">
            Uma plataforma. Dois negócios.
          </div>
          <p className="mt-4 text-stone-200 max-w-md">
            Para barbearias, salões, lanchonetes, pizzarias e hamburguerias.
          </p>
        </div>
      </div>

      {/* Right column */}
      <div className="flex items-center justify-center p-6 lg:p-12 bg-[#FDFCF8]">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-md bg-[#C96D52] text-white font-heading text-xl font-semibold">A</div>
            <span className="font-heading text-2xl font-semibold">AgendaPro</span>
          </div>

          <Tabs value={tab} onValueChange={(v) => { setTab(v); setSegment(null); }}>
            <TabsList className="grid grid-cols-2 w-full">
              <TabsTrigger value="login" data-testid="tab-login">Entrar</TabsTrigger>
              <TabsTrigger value="register" data-testid="tab-register">Criar conta</TabsTrigger>
            </TabsList>

            {/* LOGIN */}
            <TabsContent value="login" className="mt-6">
              <h1 className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-stone-900">Entrar</h1>
              <p className="mt-2 text-stone-600 text-sm">Acesse sua conta para gerenciar seu negócio.</p>

              <form onSubmit={submitLogin} className="mt-6 space-y-4">
                <div>
                  <Label htmlFor="email">E-mail</Label>
                  <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required data-testid="login-email-input" className="mt-1.5" placeholder="voce@exemplo.com" />
                </div>
                <div>
                  <Label htmlFor="password">Senha</Label>
                  <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required data-testid="login-password-input" className="mt-1.5" placeholder="••••••••" />
                </div>

                <Button type="submit" disabled={loadingLogin} data-testid="login-submit-btn" className="w-full bg-[#C96D52] hover:bg-[#B35A41] text-white">
                  {loadingLogin ? "Entrando…" : "Entrar"}
                </Button>

                <div className="flex justify-between text-sm">
                  <Link to="/forgot-password" className="text-[#C96D52] hover:text-[#B35A41]" data-testid="forgot-password-link">
                    Esqueci minha senha
                  </Link>
                  <button type="button" onClick={() => setTab("register")} className="text-stone-600 hover:text-stone-900" data-testid="goto-register-btn">
                    Criar conta →
                  </button>
                </div>
              </form>
            </TabsContent>

            {/* REGISTER */}
            <TabsContent value="register" className="mt-6">
              {!segment && (
                <>
                  <h1 className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-stone-900">Criar conta</h1>
                  <p className="mt-2 text-stone-600 text-sm">Escolha o seu segmento para começar.</p>

                  <div className="mt-6 grid grid-cols-1 gap-3">
                    <button
                      onClick={() => setSegment("barbearia")}
                      data-testid="segment-barbearia"
                      className="text-left bg-white border-2 border-stone-200 rounded-lg p-4 hover:border-[#C96D52] hover:shadow-md transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div className="text-3xl">✂️</div>
                        <div className="flex-1">
                          <div className="font-heading text-lg font-medium text-stone-900">Barbearia / Salão</div>
                          <div className="text-xs text-stone-500">Profissional autônomo · Agenda</div>
                        </div>
                        <div className="text-xs text-stone-400">→</div>
                      </div>
                      <div className="mt-3 text-xs text-stone-500 border-t border-stone-200 pt-2">
                        Grátis: até <strong>15 clientes</strong>
                      </div>
                    </button>

                    <button
                      onClick={() => setSegment("lanchonete")}
                      data-testid="segment-lanchonete"
                      className="text-left bg-stone-900 text-white rounded-lg p-4 hover:shadow-lg transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div className="text-3xl">🍔</div>
                        <div className="flex-1">
                          <div className="font-heading text-lg font-medium">Lanchonete · Pizzaria</div>
                          <div className="text-xs text-stone-300">Hamburgueria · Açaí · Delivery</div>
                        </div>
                        <div className="text-xs text-stone-400">→</div>
                      </div>
                      <div className="mt-3 text-xs text-stone-400 border-t border-stone-700 pt-2">
                        <strong className="text-amber-400">7 dias grátis</strong>, sem cartão
                      </div>
                    </button>
                  </div>

                  <p className="mt-6 text-center text-xs text-stone-500">
                    Premium: R$ 29,90/mês — uso ilimitado · suporte prioritário
                  </p>
                </>
              )}

              {segment && (
                <>
                  <button
                    onClick={() => setSegment(null)}
                    className="mb-3 text-sm text-stone-600 hover:text-stone-900 flex items-center gap-1"
                    data-testid="change-segment-link"
                  >
                    <ChevronLeft className="h-4 w-4" /> Trocar segmento
                  </button>

                  <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#F5F3EC] px-3 py-1 text-xs font-medium text-stone-700">
                    <span>{segment === "barbearia" ? "✂️" : "🍔"}</span>
                    <span>{segment === "barbearia" ? "Barbearia / Salão" : "Lanchonete / Pizzaria"}</span>
                  </div>

                  <h1 className="font-heading text-2xl font-medium tracking-tight text-stone-900">Crie sua conta</h1>
                  <p className="mt-1 text-stone-600 text-sm">
                    {segment === "barbearia" ? "Grátis até 15 clientes." : "7 dias grátis. Sem cartão de crédito."}
                  </p>

                  <form onSubmit={submitRegister} className="mt-5 space-y-4">
                    <div>
                      <Label>{segment === "barbearia" ? "Seu nome ou nome do salão" : "Nome do estabelecimento"}</Label>
                      <Input name="name" value={regForm.name} onChange={onRegChange} required className="mt-1.5" data-testid="register-name-input" />
                    </div>
                    <div>
                      <Label>E-mail</Label>
                      <Input name="email" type="email" value={regForm.email} onChange={onRegChange} required className="mt-1.5" data-testid="register-email-input" />
                    </div>
                    <div>
                      <Label>Telefone</Label>
                      <Input name="phone" value={regForm.phone} onChange={onRegChange} required placeholder="(11) 99999-9999" className="mt-1.5" data-testid="register-phone-input" />
                    </div>
                    <div>
                      <Label>Senha</Label>
                      <Input name="password" type="password" value={regForm.password} onChange={onRegChange} required minLength={6} className="mt-1.5" data-testid="register-password-input" />
                    </div>

                    <Button type="submit" disabled={loadingReg} className="w-full bg-[#C96D52] hover:bg-[#B35A41] text-white" data-testid="register-submit-btn">
                      {loadingReg ? "Criando…" : "Criar conta grátis"}
                    </Button>

                    <p className="text-center text-sm text-stone-600">
                      Já tem conta?{" "}
                      <button type="button" onClick={() => { setTab("login"); setSegment(null); }} className="text-[#C96D52] hover:text-[#B35A41]" data-testid="back-to-login-link">
                        Entrar
                      </button>
                    </p>
                  </form>
                </>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
