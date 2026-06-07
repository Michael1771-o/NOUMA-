# AgendaPro – PRD

## Problema original
Sistema SaaS de agendamento para barbearias, salões e profissionais autônomos.
Idioma: pt-BR · Moeda: R$ · Funcionar em mobile e desktop.

## Arquitetura
- Backend: FastAPI + MongoDB (motor) com auth JWT (cookie httpOnly + fallback Bearer token)
- Frontend: React 19 + React Router + shadcn/ui + Tailwind + Recharts + sonner
- Multi-tenant: cada usuário possui seus próprios clientes, serviços, agendamentos, financeiro

## Personas
1. **Dono de barbearia/salão** – gerencia agenda, clientes, serviços, financeiro
2. **Cliente final** – usa a página pública `/p/:slug` (sem login) para agendar online

## Implementado (Fev/2026)

### MVP
- Auth JWT (registro/login/logout/me/forgot-password/reset-password/upgrade-plan)
- Dashboard com total de clientes, agendamentos do dia, faturamento, próximos horários
- CRUD Clientes (com histórico por cliente)
- Agenda – visualização dia/semana/mês, agendamento rápido, status (agendado/confirmado/concluído/cancelado), busca por cliente
- CRUD Serviços (nome, duração, preço, categoria, descrição, foto, ativo/inativo)
- Histórico de atendimentos concluídos
- Financeiro: resumo diário/semanal/mensal + gráfico últimos 7 dias
- Botões WhatsApp (wa.me) em clientes e agendamentos
- Perfil do Negócio (nome, endereço, telefone, logo, horários, slug, mensagem de boas-vindas)
- Planos Free/Premium (Free limita 50 clientes; toggle manual)

### Página pública de agendamento (`/p/:slug`)
- Acessível sem login
- Mostra nome+logo+endereço+telefone da empresa
- Lista apenas serviços ativos (com foto, descrição, preço, duração)
- Fluxo de 3 passos: serviço → data/horário → nome+WhatsApp → confirmação
- Backend gera slots de 08:00 às 20:00 a cada 30min, bloqueia passados e conflitos
- Cliente novo é auto-cadastrado; existente é reaproveitado por WhatsApp
- Confirmação inclui CTA "Falar no WhatsApp"
- Botão de compartilhamento WhatsApp no painel do dono

### Multi-tenant
- Todos os endpoints autenticados filtram por `user_id`
- Slug único por business_profile
- Conflict check no POST /api/appointments (autenticado) e em /public/{slug}/book

## Credenciais
Veja `/app/memory/test_credentials.md`.
Admin é semeado automaticamente no startup via ADMIN_EMAIL/ADMIN_PASSWORD.

## Backlog priorizado (próximas iterações)

### P0 (alto impacto)
- Múltiplos profissionais por empresa (campo "staff/profissional" + seleção na página pública)
- Configuração de horário de funcionamento real (bloqueia slots fora do expediente)
- Integração de pagamento Pix na página pública (opcional por serviço)

### P1
- Lembretes automáticos por WhatsApp (Twilio ou link manual)
- Notificações push/email de novo agendamento online para o dono
- Upload de logo/foto via object storage em vez de URL

### P2
- App PWA instalável
- Relatórios financeiros avançados (por serviço, por cliente)
- Programa de fidelidade
- Multi-idioma
