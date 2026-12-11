# Conexão Supabase — Radar Dell Agnelo

## O que foi preparado
- Migration SQL para `crm_leads` e `prospecting_runs`.
- RLS por proprietário: usuário autenticado só lê/altera os próprios registros.
- Interface HTML com configuração do projeto, login por e-mail/senha, cadastro de leads, consulta, filtros e exportação CSV.
- O navegador usa somente a chave publicável. Chaves secret/service_role nunca devem ser usadas no HTML.

## Ativação necessária
1. Criar um projeto Supabase na organização da Dell Agnelo.
2. No SQL Editor, executar `supabase/migrations/20261211000100_crm_prospector.sql`.
3. Em Authentication, criar manualmente o usuário proprietário e desativar signups públicos.
4. Em Project Settings / API, copiar Project URL e publishable key.
5. Abrir `prototype/radar-supabase.html`, informar URL e publishable key e entrar com a conta criada.
6. Em Authentication / URL Configuration, adicionar o domínio de hospedagem às URLs permitidas.
7. Testar login, inserção, leitura e isolamento RLS com outro usuário antes de publicar.

## Limites desta etapa
- Nenhum projeto Supabase foi criado ou conectado por esta alteração.
- Não foram incluídas credenciais nem dados reais.
- A interface conecta diretamente ao Data API do Supabase com Auth + RLS. O motor de busca/enriquecimento do Prospector ainda precisa de backend autenticado, chaves de provedores e autorização/licença confirmada do projeto de origem.
- Não habilitar acesso anon nem colocar service_role/secret key no frontend.
