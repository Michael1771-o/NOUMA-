import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const r = await register(form);
    setLoading(false);
    if (r.ok) {
      toast.success("Conta criada com sucesso!");
      nav("/");
    } else {
      toast.error(r.error);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFCF8] flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white border border-stone-200 rounded-lg p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-md bg-[#C96D52] text-white font-heading text-xl font-semibold">A</div>
          <span className="font-heading text-2xl font-semibold">AgendaPro</span>
        </div>
        <h1 className="font-heading text-3xl font-medium tracking-tight text-stone-900">Criar conta</h1>
        <p className="mt-2 text-stone-600">Comece grátis. Sem cartão de crédito.</p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <Label htmlFor="name">Nome completo</Label>
            <Input id="name" name="name" value={form.name} onChange={onChange} required className="mt-1.5" data-testid="register-name-input" />
          </div>
          <div>
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" name="email" type="email" value={form.email} onChange={onChange} required className="mt-1.5" data-testid="register-email-input" />
          </div>
          <div>
            <Label htmlFor="phone">Telefone</Label>
            <Input id="phone" name="phone" value={form.phone} onChange={onChange} required className="mt-1.5" placeholder="(11) 99999-9999" data-testid="register-phone-input" />
          </div>
          <div>
            <Label htmlFor="password">Senha</Label>
            <Input id="password" name="password" type="password" value={form.password} onChange={onChange} required minLength={6} className="mt-1.5" data-testid="register-password-input" />
          </div>

          <Button type="submit" disabled={loading} className="w-full bg-[#C96D52] hover:bg-[#B35A41] text-white" data-testid="register-submit-btn">
            {loading ? "Criando…" : "Criar conta"}
          </Button>

          <p className="text-center text-sm text-stone-600">
            Já tem conta?{" "}
            <Link to="/login" className="text-[#C96D52] hover:text-[#B35A41]" data-testid="back-to-login-link">
              Entrar
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
