import { useEffect, useState } from "react";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { Copy, ExternalLink, Share2, MessageCircle } from "lucide-react";

const empty = { business_name: "", address: "", phone: "", logo_url: "", opening_hours: "", slug: "", welcome_message: "" };

export default function Business() {
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(false);
  const [currentSlug, setCurrentSlug] = useState("");

  useEffect(() => {
    api.get("/business").then((r) => {
      const d = r.data;
      const data = {
        business_name: d.business_name || "",
        address: d.address || "",
        phone: d.phone || "",
        logo_url: d.logo_url || "",
        opening_hours: d.opening_hours || "",
        slug: d.slug || "",
        welcome_message: d.welcome_message || "",
      };
      setForm(data);
      setCurrentSlug(d.slug || "");
    });
  }, []);

  const save = async () => {
    setLoading(true);
    try {
      const { data } = await api.put("/business", form);
      toast.success("Perfil do negócio salvo");
      if (data?.slug) {
        setCurrentSlug(data.slug);
        setForm((f) => ({ ...f, slug: data.slug }));
      }
    } catch (e) {
      toast.error(formatApiError(e));
    } finally {
      setLoading(false);
    }
  };

  const publicUrl = currentSlug ? `${window.location.origin}/p/${currentSlug}` : "";

  const copyLink = () => {
    navigator.clipboard.writeText(publicUrl);
    toast.success("Link copiado!");
  };

  const shareWa = () => {
    const msg = `Agende seu horário em ${form.business_name || "nosso estabelecimento"}: ${publicUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  };

  return (
    <div className="space-y-6 max-w-2xl" data-testid="business-page">
      <div>
        <h1 className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-stone-900">Meu Negócio</h1>
        <p className="mt-2 text-stone-600">Configure as informações da sua barbearia ou salão.</p>
      </div>

      {currentSlug && (
        <Card className="p-5 bg-stone-900 text-white border-stone-900" data-testid="public-link-card">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-stone-300 font-semibold">
            <Share2 className="h-4 w-4" /> Link público de agendamento
          </div>
          <div className="mt-2 font-mono text-sm bg-white/10 rounded-md p-3 break-all">{publicUrl}</div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" onClick={copyLink} className="bg-white text-stone-900 hover:bg-stone-100" data-testid="copy-link-btn">
              <Copy className="h-3.5 w-3.5 mr-1.5" /> Copiar
            </Button>
            <Button size="sm" onClick={shareWa} className="bg-green-600 hover:bg-green-700 text-white" data-testid="share-wa-btn">
              <MessageCircle className="h-3.5 w-3.5 mr-1.5" /> Compartilhar no WhatsApp
            </Button>
            <a href={publicUrl} target="_blank" rel="noreferrer">
              <Button size="sm" variant="outline" className="bg-transparent border-white/30 text-white hover:bg-white hover:text-stone-900" data-testid="open-public-btn">
                <ExternalLink className="h-3.5 w-3.5 mr-1.5" /> Abrir
              </Button>
            </a>
          </div>
        </Card>
      )}

      <Card className="p-6 bg-white border-stone-200 space-y-5">
        <div className="flex items-center gap-4">
          <div className="h-20 w-20 rounded-md bg-[#F5F3EC] flex items-center justify-center overflow-hidden border border-stone-200">
            {form.logo_url ? (
              <img src={form.logo_url} alt="Logo" className="h-full w-full object-cover" />
            ) : (
              <span className="font-heading text-3xl text-[#C96D52]">{(form.business_name || "A").charAt(0).toUpperCase()}</span>
            )}
          </div>
          <div className="flex-1">
            <Label>URL do Logo</Label>
            <Input value={form.logo_url} onChange={(e) => setForm({ ...form, logo_url: e.target.value })} placeholder="https://..." className="mt-1.5" data-testid="business-logo-input" />
          </div>
        </div>

        <div>
          <Label>Nome do estabelecimento</Label>
          <Input value={form.business_name} onChange={(e) => setForm({ ...form, business_name: e.target.value })} className="mt-1.5" data-testid="business-name-input" />
        </div>

        <div>
          <Label>Link público (slug)</Label>
          <div className="mt-1.5 flex items-center gap-2">
            <span className="text-sm text-stone-500 whitespace-nowrap">/p/</span>
            <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="minha-barbearia" data-testid="business-slug-input" />
          </div>
          <p className="text-xs text-stone-500 mt-1">Apenas letras, números e hífens. Será normalizado automaticamente.</p>
        </div>

        <div>
          <Label>Endereço</Label>
          <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-1.5" data-testid="business-address-input" />
        </div>

        <div>
          <Label>Telefone</Label>
          <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1.5" data-testid="business-phone-input" />
        </div>

        <div>
          <Label>Horário de funcionamento</Label>
          <Textarea
            rows={3}
            value={form.opening_hours}
            onChange={(e) => setForm({ ...form, opening_hours: e.target.value })}
            placeholder="Seg-Sex: 9h às 19h&#10;Sáb: 9h às 17h"
            className="mt-1.5"
            data-testid="business-hours-input"
          />
        </div>

        <div>
          <Label>Mensagem de boas-vindas (página pública)</Label>
          <Textarea
            rows={2}
            value={form.welcome_message}
            onChange={(e) => setForm({ ...form, welcome_message: e.target.value })}
            placeholder="Agradecemos a preferência! Selecione um serviço abaixo."
            className="mt-1.5"
            data-testid="business-welcome-input"
          />
        </div>

        <div className="flex justify-end">
          <Button onClick={save} disabled={loading} className="bg-[#C96D52] hover:bg-[#B35A41]" data-testid="business-save-btn">
            {loading ? "Salvando…" : "Salvar alterações"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
