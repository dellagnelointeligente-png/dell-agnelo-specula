# Dell Agnelo | CRM — Arquitetura de Leads, Parceiros e Canais

**Status:** especificação inicial
**Operação:** usuária única, acesso autenticado, sincronização online entre celular e computador.
**Marca:** DELL AGNELO | INSIDER PROTOCOL
**Slogan:** Movimentos silenciosos. Resultados extraordinários.

## 1. Objetivo
Unificar captação de leads, acompanhamento comercial e gestão dos canais/parcerias em um painel privado. O CRM não substitui os portais externos dos parceiros: registra links, códigos, referências, indicadores informados pela usuária e atalhos para abrir cada portal.

## 2. Arquitetura
- Site público: apresentação institucional, páginas de soluções e formulário curto.
- CRM privado: login individual, pipeline, agenda, carteira, relatórios e módulo Canais & Parceiros.
- Backend recomendado: Supabase (PostgreSQL + Auth + Row Level Security).
- Frontend responsivo: React ou HTML/CSS/JS modular.
- Hospedagem: Vercel ou Netlify.
- Repositório: GitHub.
- Canva: identidade e conteúdo visual do site institucional. A publicação no domínio Canva atual depende de edição/publicação no próprio Canva e não é alterada por commits do GitHub.

## 3. Canais e parceiros fornecidos

| Canal | URL | Identificador | Uso no CRM |
|---|---|---|---|
| Sua Contemplada | https://suacontemplada.com.br/parceiros/barbara-agnelo | Perfil público de parceira | Link de apresentação e encaminhamento |
| Solva | https://www.usesolva.com.br/seja-parceiro?ref=dellagnelo-e14c | ref=dellagnelo-e14c | Link de parceria/indicação |
| C-Mova | https://app.c-mova.com/r/7D5B9F72 | Código 7D5B9F72 | Link individual de indicação |
| Portal de Consulta — Diagnóstico | https://app.portaldeconsulta.com.br/diag/7D5B9F72 | Código 7D5B9F72 | Link de venda, indicado como plano superior |
| Portal de Consulta — Rating | https://app.portaldeconsulta.com.br/rating-venda/7D5B9F72 | Código 7D5B9F72 | Link de venda, indicado como plano superior |
| Portal de Consulta — Limpa Nome | https://app.portaldeconsulta.com.br/limpa-nome-venda/7D5B9F72 | Código 7D5B9F72 | Link de venda, indicado como plano superior |

**Nota de integração:** os links foram fornecidos pela usuária. Não foi verificada API, webhook, autorização OAuth ou integração técnica dos portais. Até existir documentação e credenciais oficiais, o CRM deve oferecer links externos e permitir registro/importação manual de resultados, sem simular sincronização automática.

## 4. Módulo Canais & Parceiros
Cada canal terá nome, categoria, URL oficial e URL de indicação, código, estado, data da última conferência, observações, botão para abrir o portal externo e indicadores manuais/importados com origem e data.

### Dados do painel C-Mova / Portal de Consulta informados pela usuária
Snapshot informado em 05/12/2026, não validado por API:
- Plano de carreira: E-One atual; progresso exibido 0%; próximo nível E-Two; referência exibida R$ 5.000,00.
- Consultores ativos: 0 (0 diretos).
- Saldo de comissões: R$ 0,00.
- Saldo de vendas: R$ 0,00.
- Total ganho: R$ 0,00.
- Comissões no mês: R$ 0,00 (dezembro/2026).
- Compras: R$ 0,00; 0 serviços.
- Premiações: níveis exibidos 1 a 5, metas de R$ 3 mil, R$ 5 mil, R$ 10 mil, R$ 20 mil e R$ 50 mil; valores exibidos R$ 125, R$ 250, R$ 500, R$ 1.000 e R$ 2.500.
- Margens exibidas: Diagnóstico R$ 30,00; Rating R$ 847,00; Limpa Nome R$ 747,00.
- Preços exibidos: BACEN R$ 990,00; Remove Escavador R$ 400,00; Remove GMN R$ 400,00; Rating R$ 350,00; Limpa Nome R$ 239,90; Reputação RA R$ 95,00; Diagnóstico R$ 49,90.
- Agenda exibida: APN — apresentação ao vivo com Calil Nassar, evento online listado para 7 de dezembro às 19h30. Confirmar data/ano e fuso no portal antes de criar lembrete.

Valores, preços, margens, metas e eventos são registros declarados pela usuária a partir do painel, não preços confirmados externamente nem garantia de comissão, disponibilidade, remuneração ou elegibilidade. Armazenar com source = user_provided_snapshot e captured_at.

## 5. Funil de leads
Novo → Contato iniciado → Diagnóstico agendado → Em análise → Proposta enviada → Negociação → Convertido / Perdido.

Campos mínimos do lead: nome, telefone/WhatsApp, e-mail opcional, PF/PJ, cidade/UF, interesse, origem/campanha/parceiro e código de indicação, etapa, prioridade, próxima ação, data e consentimento/finalidade.

Não pedir CPF, senha, extrato, documentos bancários ou dados financeiros detalhados no formulário público inicial. A coleta posterior deve ocorrer em canal seguro, com finalidade definida e acesso restrito.

## 6. Modelo de dados sugerido
- leads: cadastro e origem do contato.
- lead_interactions: histórico de mensagens, ligações, reuniões e notas.
- tasks: retornos, agenda e vencimentos.
- proposals: soluções, valores, status e validade.
- partners: cadastro dos canais e parceiros.
- partner_links: URLs, códigos de indicação, tipo de link e status.
- partner_metrics: métricas com valor, moeda, período, origem e data de captura.
- partner_events: eventos informados/importados, data, fuso e URL de origem.
- consents: consentimentos e versões do aviso.
- audit_logs: alterações importantes.

## 7. Segurança e sincronização
- Supabase Auth com uma única conta proprietária.
- Row Level Security habilitada em todas as tabelas.
- Nenhuma chave secreta no frontend ou no repositório.
- Formulário público envia apenas para endpoint/função controlada, sem permissão de leitura.
- Backups, política de retenção e exportação.
- Separação entre dados de lead e métricas de parceiros.
- Histórico de origem para distinguir dados digitados, importados e sincronizados por API.

## 8. Integrações futuras
1. Confirmar com cada parceiro se existe API, webhook ou exportação CSV oficial.
2. Solicitar documentação, escopos, política de dados e autorização.
3. Implementar sincronização somente após validação técnica e contratual.
4. Até lá, usar links externos, atualização manual e importação CSV com trilha de auditoria.

## 9. Pendências antes de produção
- Criar projeto Supabase e configurar domínio/redirects de autenticação.
- Configurar hospedagem e variáveis de ambiente secretas.
- Implementar formulário e CRM.
- Validar políticas LGPD, aviso de privacidade e retenção.
- Testar no iPhone e desktop.
- Publicar o site de captação e manter o site Canva existente até validar a nova versão.