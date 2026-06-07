import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { Toaster } from "sonner";
import { Clock, MapPin, Phone, Check, ChevronLeft, MessageCircle } from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function formatBRL(n) {
  return (n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function todayStr() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function fmtTime(iso) {
  return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export default function PublicBooking() {
  const { slug } = useParams();
  const [biz, setBiz] = useState(null);
  const [error, setError] = useState("");
  const [step, setStep] = useState("service"); // service | datetime | info | done
  const [selectedService, setSelectedService] = useState(null);
  const [date, setDate] = useState(todayStr());
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [clientName, setClientName] = useState("");
  const [clientWa, setClientWa] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    axios.get(`${API}/public/${slug}`).then((r) => setBiz(r.data)).catch(() => setError("Empresa não encontrada"));
  }, [slug]);

  useEffect(() => {
    if (!selectedService) return;
    setLoadingSlots(true);
    axios.get(`${API}/public/${slug}/slots`, { params: { service_id: selectedService.id, date } })
      .then((r) => setSlots(r.data.slots))
      .finally(() => setLoadingSlots(false));
  }, [selectedService, date, slug]);

  const book = async () => {
    if (!clientName.trim() || !clientWa.trim()) {
      toast.error("Informe seu nome e WhatsApp");
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await axios.post(`${API}/public/${slug}/book`, {
        client_name: clientName,
        client_whatsapp: clientWa,
        service_id: selectedService.id,
        start_time: selectedSlot.start,
      });
      setConfirmation(data);
      setStep("done");
    } catch (e) {
      const d = e?.response?.data?.detail;
      toast.error(typeof d === "string" ? d : "Erro ao agendar. Tente outro horário.");
    } finally {
      setSubmitting(false);
    }
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDFCF8] p-6">
        <Card className="p-8 max-w-md text-center">
          <h1 className="font-heading text-2xl text-stone-900">Empresa não encontrada</h1>
          <p className="mt-2 text-stone-600">Verifique o link e tente novamente.</p>
        </Card>
      </div>
    );
  }
  if (!biz) return <div className="min-h-screen flex items-center justify-center text-stone-500">Carregando…</div>;

  return (
    <div className="min-h-screen bg-[#FDFCF8]">
      <Toaster position="top-right" richColors />
      <header className="bg-white border-b border-stone-200">
        <div className="max-w-4xl mx-auto px-6 py-6 flex items-center gap-4">
          <div className="h-16 w-16 rounded-md bg-[#F5F3EC] flex items-center justify-center overflow-hidden border border-stone-200">
            {biz.logo_url ? (
              <img src={biz.logo_url} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="font-heading text-3xl text-[#C96D52]">{biz.business_name.charAt(0).toUpperCase()}</span>
            )}
          </div>
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-medium text-stone-900">{biz.business_name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-stone-500">
              {biz.address && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {biz.address}</span>}
              {biz.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {biz.phone}</span>}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        {step !== "done" && (
          <div className="mb-6 flex items-center gap-2 text-sm">
            <span className={`px-3 py-1 rounded-full ${step === "service" ? "bg-[#C96D52] text-white" : "bg-stone-200 text-stone-600"}`}>1. Serviço</span>
            <span className={`px-3 py-1 rounded-full ${step === "datetime" ? "bg-[#C96D52] text-white" : "bg-stone-200 text-stone-600"}`}>2. Data/Hora</span>
            <span className={`px-3 py-1 rounded-full ${step === "info" ? "bg-[#C96D52] text-white" : "bg-stone-200 text-stone-600"}`}>3. Seus dados</span>
          </div>
        )}

        {step === "service" && (
          <div>
            {biz.welcome_message && <p className="mb-6 text-stone-600 italic">{biz.welcome_message}</p>}
            <h2 className="font-heading text-xl font-medium text-stone-900 mb-4">Escolha um serviço</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {biz.services.length === 0 && (
                <Card className="col-span-full p-8 text-center text-stone-500">Nenhum serviço disponível no momento.</Card>
              )}
              {biz.services.map((s) => (
                <button
                  key={s.id}
                  onClick={() => { setSelectedService(s); setStep("datetime"); }}
                  className="text-left bg-white border border-stone-200 rounded-lg p-5 hover:border-[#C96D52] hover:shadow-md transition-all"
                  data-testid={`public-service-${s.id}`}
                >
                  {s.photo_url && (
                    <img src={s.photo_url} alt="" className="h-32 w-full object-cover rounded-md mb-3" />
                  )}
                  <div className="text-xs uppercase tracking-wider text-stone-500 font-semibold">{s.category || "Serviço"}</div>
                  <div className="font-heading text-xl font-medium mt-1">{s.name}</div>
                  {s.description && <p className="mt-1 text-sm text-stone-600 line-clamp-2">{s.description}</p>}
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-sm text-stone-500 flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {s.duration_minutes} min</span>
                    <span className="font-heading text-lg font-medium text-[#C96D52]">{formatBRL(s.price)}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === "datetime" && selectedService && (
          <div>
            <button onClick={() => setStep("service")} className="mb-4 text-sm text-stone-600 hover:text-stone-900 flex items-center gap-1" data-testid="public-back-service">
              <ChevronLeft className="h-4 w-4" /> Voltar
            </button>
            <Card className="p-6 bg-white border-stone-200">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="text-xs uppercase tracking-wider text-stone-500">Serviço escolhido</div>
                  <div className="font-heading text-xl font-medium">{selectedService.name}</div>
                </div>
                <div className="text-right">
                  <div className="font-heading text-lg text-[#C96D52]">{formatBRL(selectedService.price)}</div>
                  <div className="text-xs text-stone-500">{selectedService.duration_minutes} min</div>
                </div>
              </div>
              <div className="mt-4">
                <Label>Data</Label>
                <Input type="date" value={date} min={todayStr()} onChange={(e) => setDate(e.target.value)} className="mt-1.5 max-w-xs" data-testid="public-date-input" />
              </div>
              <div className="mt-6">
                <Label>Horários disponíveis</Label>
                {loadingSlots ? (
                  <div className="mt-2 text-stone-500 text-sm">Carregando…</div>
                ) : (
                  <div className="mt-2 grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {slots.filter(s => s.available).length === 0 && (
                      <div className="col-span-full text-stone-500 text-sm">Nenhum horário disponível neste dia.</div>
                    )}
                    {slots.map((s) => (
                      <button
                        key={s.start}
                        disabled={!s.available}
                        onClick={() => { setSelectedSlot(s); setStep("info"); }}
                        className={`px-3 py-2 rounded-md border text-sm font-medium ${
                          s.available
                            ? "bg-white border-stone-300 hover:border-[#C96D52] hover:bg-[#F5F3EC]"
                            : "bg-stone-50 border-stone-200 text-stone-400 cursor-not-allowed line-through"
                        }`}
                        data-testid={`slot-${s.start}`}
                      >
                        {fmtTime(s.start)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </div>
        )}

        {step === "info" && selectedSlot && (
          <div>
            <button onClick={() => setStep("datetime")} className="mb-4 text-sm text-stone-600 hover:text-stone-900 flex items-center gap-1" data-testid="public-back-datetime">
              <ChevronLeft className="h-4 w-4" /> Voltar
            </button>
            <Card className="p-6 bg-white border-stone-200 max-w-md">
              <h2 className="font-heading text-xl font-medium mb-4">Seus dados</h2>
              <div className="bg-[#F5F3EC] rounded-md p-3 mb-4 text-sm">
                <div className="font-medium text-stone-900">{selectedService.name}</div>
                <div className="text-stone-600">{new Date(selectedSlot.start).toLocaleString("pt-BR", { dateStyle: "long", timeStyle: "short" })}</div>
                <div className="text-[#C96D52] font-medium mt-1">{formatBRL(selectedService.price)}</div>
              </div>
              <div className="space-y-3">
                <div>
                  <Label>Nome *</Label>
                  <Input value={clientName} onChange={(e) => setClientName(e.target.value)} className="mt-1.5" data-testid="public-name-input" />
                </div>
                <div>
                  <Label>WhatsApp *</Label>
                  <Input value={clientWa} onChange={(e) => setClientWa(e.target.value)} placeholder="(11) 99999-9999" className="mt-1.5" data-testid="public-wa-input" />
                </div>
              </div>
              <Button onClick={book} disabled={submitting} className="w-full mt-5 bg-[#C96D52] hover:bg-[#B35A41]" data-testid="public-confirm-btn">
                {submitting ? "Agendando…" : "Confirmar agendamento"}
              </Button>
            </Card>
          </div>
        )}

        {step === "done" && confirmation && (
          <Card className="p-8 bg-white border-stone-200 max-w-md mx-auto text-center" data-testid="public-success">
            <div className="mx-auto h-14 w-14 rounded-full bg-green-100 flex items-center justify-center text-green-600">
              <Check className="h-7 w-7" />
            </div>
            <h2 className="font-heading text-2xl font-medium mt-4">Agendamento confirmado!</h2>
            <p className="mt-2 text-stone-600">
              Seu horário em <strong>{confirmation.business_name}</strong> está garantido.
            </p>
            <div className="mt-4 bg-[#F5F3EC] rounded-md p-4 text-left text-sm">
              <div><strong>Serviço:</strong> {confirmation.service_name}</div>
              <div><strong>Quando:</strong> {new Date(confirmation.start_time).toLocaleString("pt-BR", { dateStyle: "long", timeStyle: "short" })}</div>
            </div>
            {confirmation.business_phone && (
              <a
                href={`https://wa.me/${confirmation.business_phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Olá! Acabei de agendar ${confirmation.service_name} via AgendaPro.`)}`}
                target="_blank" rel="noreferrer"
                className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-md bg-green-600 hover:bg-green-700 text-white text-sm"
                data-testid="public-wa-contact"
              >
                <MessageCircle className="h-4 w-4" /> Falar no WhatsApp
              </a>
            )}
          </Card>
        )}

        <footer className="mt-12 text-center text-xs text-stone-400">
          Powered by <span className="font-heading font-medium">AgendaPro</span>
        </footer>
      </main>
    </div>
  );
}
