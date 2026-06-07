import { useState } from "react";
import { Link } from "react-router-dom";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState("request"); // request | reset

  const requestToken = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post("/auth/forgot-password", { email });
      if (data.reset_token) {
        setToken(data.reset_token);
        toast.success("Token de redefinição gerado");
        setStep("reset");
      } else {
        toast.info("Se o e-mail existir, um token foi gerado. Verifique o servidor.");
      }
    } catch (e) {
      toast.error(formatApiError(e));
    } finally {
      setLoading(false);
    }
  };

  const resetPwd = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/auth/reset-password", { token, new_password: newPassword });
      toast.success("Senha redefinida! Faça login novamente.");
      setStep("done");
    } catch (e) {
      toast.error(formatApiError(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFCF8] flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white border border-stone-200 rounded-lg p-8">
        <h1 className="font-heading text-3xl font-medium text-stone-900">Recuperar senha</h1>
        <p className="mt-2 text-stone-600 text-sm">Informe seu e-mail para gerar um token de redefinição.</p>

        {step === "request" && (
          <form onSubmit={requestToken} className="mt-6 space-y-4">
            <div>
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="mt-1.5" data-testid="forgot-email-input" />
            </div>
            <Button type="submit" disabled={loading} className="w-full bg-[#C96D52] hover:bg-[#B35A41]" data-testid="forgot-submit-btn">
              {loading ? "Enviando…" : "Gerar token"}
            </Button>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={resetPwd} className="mt-6 space-y-4">
            <div>
              <Label htmlFor="token">Token</Label>
              <Input id="token" value={token} onChange={(e) => setToken(e.target.value)} required className="mt-1.5" data-testid="reset-token-input" />
            </div>
            <div>
              <Label htmlFor="newpw">Nova senha</Label>
              <Input id="newpw" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={6} className="mt-1.5" data-testid="reset-newpw-input" />
            </div>
            <Button type="submit" disabled={loading} className="w-full bg-[#C96D52] hover:bg-[#B35A41]" data-testid="reset-submit-btn">
              {loading ? "Salvando…" : "Redefinir senha"}
            </Button>
          </form>
        )}

        {step === "done" && (
          <div className="mt-6 text-center">
            <p className="text-stone-700">Sua senha foi atualizada com sucesso.</p>
          </div>
        )}

        <p className="mt-6 text-center text-sm">
          <Link to="/login" className="text-[#C96D52] hover:text-[#B35A41]">Voltar ao login</Link>
        </p>
      </div>
    </div>
  );
}
