# Incorporação do Prospector à Dell Agnelo

**Status:** proposta técnica versionada em branch; ainda não implantada em produção.  
**Branch:** `feat/prospector-lead-intelligence`  
**Projeto de referência:** https://github.com/paulogirto-hub/prospector  
**Repositório de destino:** https://github.com/dellagnelointeligente-png/dell-agnelo-specula

## 1. Objetivo e limite da incorporação

Incorporar a capacidade de prospecção B2B do Prospector como módulo de inteligência comercial da Dell Agnelo, preservando o CRM como sistema central de relacionamento e operação.

Esta entrega documenta a arquitetura de integração. Não copia código do repositório de terceiros, não importa dados de leads, não cria credenciais e não altera o ambiente hospedado. O repositório de referência não apresentou arquivo LICENSE na inspeção realizada; portanto, a reutilização, redistribuição ou adaptação do código depende de confirmação de licença e autorização do titular.

## 2. Arquitetura-alvo

```
Fontes públicas e APIs autorizadas
        |
        v
Prospector / Discovery & Enrichment
(Serper, BrasilAPI e provedores aprovados)
        |
        v
Camada de integração Dell Agnelo
(adaptadores, validação, deduplicação, fila)
        |
        v
PostgreSQL central
        |
        +--> CRM Dell Agnelo / pipeline
        +--> Diagnósticos e scoring
        +--> Market intelligence
        +--> Relatórios e auditoria
```

### Princípio de responsabilidade

- **Prospector:** encontra e enriquece empresas, calcula indicadores de presença digital e gera análises assistidas por IA.
- **Dell Agnelo CRM:** mantém o cadastro mestre, relacionamento, responsáveis, tarefas, oportunidades, propostas e histórico.
- **PostgreSQL:** fonte central de verdade. Nenhum módulo deve manter uma base paralela definitiva de clientes.
- **Camada de integração:** normaliza payloads, valida origem, aplica idempotência, registra falhas e impede duplicação.

## 3. Módulos incorporados

| Módulo | Função na Dell Agnelo | Regra |
|---|---|---|
| Discovery | Busca empresas por nicho, cidade e UF | Registrar consulta, fonte, data e limites |
| Enrichment | Complementa site, telefone comercial, redes e CNPJ | Guardar fonte por campo e data de verificação |
| Digital Presence Score | Prioriza empresas por presença digital | Score não equivale a crédito, risco ou capacidade financeira |
| Market Analysis | Resume mercado, concorrência e oportunidades | Exibir hipóteses e evidências separadamente |
| Lead Analysis | Sugere forças, lacunas e abordagem | Revisão humana antes de contato |
| Full Diagnosis | Recomenda prioridade e serviços potenciais | Não inferir faturamento real sem fonte verificável |
| PWA / SSE | Interface instalável e atualização de execução | Cache não deve armazenar segredos ou dados sensíveis |

## 4. Modelo de dados PostgreSQL

A especificação CRM existente recomenda Supabase (PostgreSQL + Auth + RLS). O módulo Prospector deve se conectar por API de backend, nunca diretamente do navegador ao banco com chave privilegiada.

Tabelas sugeridas:

- `companies`: empresa canônica, CNPJ normalizado quando disponível, razão social, nome fantasia, CNAE, porte e situação cadastral.
- `company_locations`: endereços comerciais e geográficos, com origem e data de verificação.
- `company_contacts`: canais corporativos de contato, tipo, valor, origem, status e data de verificação.
- `company_social_profiles`: URL e plataforma de perfis públicos corporativos.
- `lead_sources`: fonte, consulta, URL de referência, provedor, data de coleta e termos aplicáveis.
- `discovery_runs`: nicho, cidade, UF, parâmetros, status, custo estimado e timestamps.
- `lead_enrichments`: resultados brutos controlados e campos normalizados, com versão do adaptador.
- `lead_scores`: score, componentes, versão da regra e data de cálculo.
- `ai_diagnostics`: análise, modelo, versão do prompt, evidências utilizadas e revisão humana.
- `crm_leads`: vínculo da empresa com o funil comercial, responsável, etapa, prioridade e próxima ação.
- `lead_interactions`: histórico de contatos e notas operacionais.
- `consents`: base legal/finalidade aplicável quando houver dado pessoal, registro de oposição e preferências de contato.
- `audit_logs`: ator, ação, registro afetado, timestamp e metadados mínimos.

### Chaves e deduplicação

1. CNPJ normalizado é identificador preferencial para pessoa jurídica, quando disponível e válido.
2. Sem CNPJ, usar chave composta revisável (nome normalizado + município/UF + domínio), sem fusão automática irreversível.
3. Telefones e e-mails não devem ser tratados isoladamente como identidade da empresa.
4. Toda atualização conserva origem, data de coleta e histórico anterior relevante.
5. Operações de importação devem ser idempotentes e gerar relatório de conflitos.

## 5. Contrato de integração

Criar endpoints internos versionados, por exemplo:

- `POST /api/v1/prospecting/runs`: solicita uma pesquisa.
- `GET /api/v1/prospecting/runs/{run_id}`: consulta status e resumo.
- `GET /api/v1/prospecting/runs/{run_id}/results`: lista resultados paginados.
- `POST /api/v1/prospecting/results/{result_id}/promote`: promove empresa ao CRM após validação.
- `POST /api/v1/prospecting/results/{result_id}/reanalyze`: agenda novo enriquecimento/diagnóstico.

O adaptador do Prospector deve mapear o formato atual para um contrato interno estável. Não acoplar o CRM aos nomes de campos internos do projeto externo.

## 6. Migração do armazenamento JSON

O Prospector consultado persiste pesquisas em arquivos JSON no diretório configurado por `DATA_DIR`, montado em volume Docker. Isso é adequado para protótipo/uso limitado, mas não será a base definitiva multiusuário.

Plano de migração:

1. Inventariar arquivos JSON e confirmar volume, cópias de segurança e titularidade dos dados.
2. Validar esquema e identificar registros incompletos, duplicados e dados pessoais.
3. Criar importador somente leitura em ambiente de homologação.
4. Converter cada execução em `discovery_runs` e cada empresa em `companies`/tabelas relacionadas.
5. Produzir relatório de contagem, rejeições, duplicidades e amostras de reconciliação.
6. Validar com a proprietária antes de qualquer carga de produção.
7. Manter exportação de contingência e plano de rollback.

**Não executar migração destrutiva nem apagar os JSON originais durante a primeira carga.**

## 7. Segurança, LGPD e governança

- A política de segurança publicada pelo projeto de referência declara que a API não possui autenticação e que o armazenamento é baseado em arquivos. Não expor essa API diretamente à internet nem conectá-la ao CRM de produção antes de corrigir esses pontos.
- Exigir autenticação, autorização por função, TLS, gestão segura de segredos, rate limiting por usuário e logs sem tokens.
- Ativar RLS em tabelas acessíveis via Supabase e manter operações privilegiadas apenas no backend.
- Definir finalidade e base legal para cada tratamento de dado pessoal. Dados empresariais podem conter dados pessoais de empresários individuais, representantes e contatos.
- Coletar apenas dados necessários; respeitar termos de uso, robots/limites dos provedores e restrições de cada fonte. Não contornar login, CAPTCHA ou controles técnicos.
- Manter canal para correção, oposição, eliminação quando aplicável e atendimento aos direitos dos titulares.
- Não usar score de presença digital como score de crédito, risco financeiro ou decisão automatizada de concessão de crédito.
- Mensagens de WhatsApp geradas por IA são rascunhos: exigir revisão humana, identificação adequada e respeito às regras do canal e às preferências do contato.

## 8. Etapas de implementação

### Fase 0 — Pré-requisitos
- Confirmar licença e autorização para reutilizar o código do Prospector.
- Confirmar acesso ao ambiente de hospedagem, volume de dados e variáveis de ambiente.
- Revisar política de privacidade, finalidade e fontes permitidas.

### Fase 1 — Fundação
- Criar schema PostgreSQL e migrações versionadas.
- Configurar Auth, RLS, perfis e trilha de auditoria.
- Implementar adaptador de integração e contrato interno.

### Fase 2 — Discovery e enriquecimento
- Integrar provedores autorizados via backend.
- Persistir resultados com proveniência por campo.
- Adicionar deduplicação, filas, retentativas e limites de custo.

### Fase 3 — Inteligência e CRM
- Versionar score e critérios.
- Persistir análises de IA e evidências.
- Permitir promoção manual de empresa para lead do CRM.
- Criar pipeline, tarefas, histórico e relatórios.

### Fase 4 — Operação
- Testes de segurança, carga, recuperação e backup.
- Testes mobile/PWA, SSE e fallback.
- Homologação com conjunto de dados controlado.
- Liberação gradual após aceite da proprietária.

## 9. Critérios de aceite

- Nenhum segredo versionado no GitHub ou frontend.
- Usuário não autenticado não acessa dados privados.
- RLS validada em testes positivos e negativos.
- Cada campo enriquecido tem fonte e timestamp.
- Reexecução da mesma pesquisa não cria duplicatas.
- Leads só entram no pipeline após promoção/validação.
- Score informa versão e composição, sem ser confundido com score financeiro.
- Importação JSON tem reconciliação e rollback.
- Exportação, backup e exclusão conforme política de retenção.
- PWA não persiste dados sensíveis em cache offline.

## 10. Referências técnicas inspecionadas

- Projeto Prospector: https://github.com/paulogirto-hub/prospector
- Persistência JSON: https://github.com/paulogirto-hub/prospector/blob/main/backend/app/services/persistence.py
- Configuração: https://github.com/paulogirto-hub/prospector/blob/main/backend/app/config/settings.py
- Docker Compose: https://github.com/paulogirto-hub/prospector/blob/main/docker-compose.yml
- Política de segurança: https://github.com/paulogirto-hub/prospector/blob/main/SECURITY.md
- API: https://github.com/paulogirto-hub/prospector/blob/main/docs/API.md
- Arquitetura CRM Dell Agnelo: https://github.com/dellagnelointeligente-png/dell-agnelo-specula/blob/main/docs/arquitetura-crm-leads-parceiros.md

---

**Situação atual:** arquitetura de incorporação documentada em branch de trabalho. Nenhum serviço foi implantado, nenhuma chave foi configurada e nenhuma base de leads foi copiada ou migrada.
