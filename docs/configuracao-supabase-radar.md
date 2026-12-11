# Configuração do Radar com Supabase

## O que esta entrega conecta
- Supabase Auth: login, criação de conta e encerramento de sessão.
- PostgreSQL: leitura de empresas, contagem de leads e solicitações de pesquisa.
- RLS: cada usuário autenticado só enxerga e altera registros cujo `owner_id` corresponde à própria sessão.
- Promoção manual de uma empresa cadastrada para o pipeline CRM.

## Pré-requisitos
1. Criar um projeto Supabase sob controle da Dell Agnelo.
2. No painel Supabase, abrir SQL Editor e executar integralmente `supabase/migrations/202612110001_prospector_core.sql`.
3. Em Authentication > URL Configuration, configurar a URL de hospedagem do protótipo e os redirect URLs necessários.
4. Em Authentication > Providers, habilitar Email. Para produção, manter confirmação de e-mail e política de senha forte.
5. Copiar `prototype/supabase-config.example.js` para `prototype/supabase-config.js`.
6. Preencher `SUPABASE_URL` e `SUPABASE_ANON_KEY` com Project URL e chave pública/anon do projeto. A chave anon pode estar no frontend porque o acesso é protegido por Auth e RLS. **Nunca colocar service_role, senha de banco ou token privado no HTML, JS ou GitHub.**
7. Hospedar o diretório do protótipo em HTTPS. Abrir o HTML diretamente como arquivo local pode impedir imports ES modules; use servidor estático local ou hospedagem HTTPS.

## Validação inicial
- Criar a conta proprietária.
- Confirmar o e-mail, se exigido.
- Entrar no Radar.
- Inserir registros de teste na tabela `companies` pelo painel Supabase, preenchendo `legal_name`, `city`, `state` e opcionalmente `segment`.
- Confirmar que só a sessão proprietária visualiza os registros.
- Promover uma empresa e confirmar a criação em `crm_leads`.

## Limites desta fase
- A interface já autentica e lê/grava no Supabase quando configurada.
- O botão Registrar pesquisa grava uma solicitação `pending` em `discovery_runs`; ainda não executa pesquisa externa.
- Falta implementar um worker/backend autenticado para consumir a fila, chamar Serper/BrasilAPI ou outros provedores autorizados, enriquecer e gravar os resultados.
- Não há integração com o repositório externo Prospector nesta entrega. A licença/autorização do código de terceiros continua pendente.
- Não foram configuradas credenciais, hospedagem, domínio, API keys nem dados reais nesta etapa.

## Segurança
A chave pública/anon só é segura com as políticas RLS aplicadas. Não desabilite RLS. Antes de uso com dados reais, validar políticas com duas contas distintas, configurar backups e revisar retenção, privacidade e base legal LGPD.
