# Pipeline local de prospecção e due diligence — Leeds

## Objetivo

Preparar uma ingestão local, reproduzível e baseada em fontes oficiais para identificar empresas registradas ou com presença territorial em Leeds, Reino Unido. Os CSVs em `data/templates/` são modelos vazios: não contêm empresas, indicadores ou resultados inventados.

## Recorte geográfico

- Área principal: Leeds metropolitan district / local authority.
- Código geográfico ONS: `E08000035`.
- Regra de inclusão: priorizar empresas cujo endereço registrado ou evidência territorial verificável esteja em Leeds. Não confundir endereço de registered office com prova de operação física.
- Guardar postcode e código geográfico original; não inferir localização apenas pelo nome da empresa.

## Fontes oficiais e disponibilidade

1. **Companies House — registro público:** https://find-and-update.company-information.service.gov.uk/ . Consulta pública de status, datas, SIC, filings, officers e charges conforme o registro.
2. **Companies House API:** https://developer.company-information.service.gov.uk/ . A API pública permite leitura programática, mas exige chave de API. As rotas de dados públicos são somente leitura (`GET`); guardar a chave em variável de ambiente, nunca no repositório.
3. **Companies House bulk data:** https://download.companieshouse.gov.uk/en_output.html . Produtos de dados em lote disponíveis publicamente; validar conteúdo, periodicidade e licença/termos de cada arquivo antes de ingestão.
4. **ONS Local Indicators — Leeds:** https://www.ons.gov.uk/explore-local-statistics/areas/E08000035-leeds/indicators . Página de indicadores territoriais com opções de download CSV/CSVW/XLSX.
5. **ONS Leeds geography:** https://www.ons.gov.uk/explore-local-statistics/areas/E08000035-leeds . Confirma Leeds como metropolitan district e o código `E08000035`.
6. **ONS Open Geography Portal:** https://geoportal.statistics.gov.uk/ . Limites e códigos oficiais para validar geografia, não cadastro empresarial.

## Arquivos de ingestão

| Arquivo | Finalidade |
|---|---|
| `data/templates/companies_house_leeds.csv` | Registro empresarial e campos públicos da Companies House |
| `data/templates/ons_leeds_indicators.csv` | Indicadores territoriais ONS com unidade, período e metodologia |
| `data/templates/leeds_due_diligence.csv` | Consolidação de evidências e revisão de due diligence |

## Fluxo recomendado

1. **Coleta Companies House:** usar pesquisa de empresas e, para cada `company_number`, consultar perfil, filing history e charges quando necessário. Registrar URL, dataset/endpoint e timestamp UTC.
2. **Coleta ONS:** baixar o CSV/CSVW oficial do indicador escolhido e preservar arquivo bruto, metadados, unidade, período e data de publicação.
3. **Normalização:** preservar `company_number`; normalizar postcodes sem apagar o valor original; manter SIC como código e descrição separáveis.
4. **Filtro geográfico:** filtrar por postcode/endereço e validar a correspondência com `E08000035`. Casos ambíguos ficam para revisão manual.
5. **Enriquecimento territorial:** associar indicadores ONS por código geográfico e período. Não atribuir um indicador agregado a uma empresa como se fosse dado financeiro individual.
6. **Due diligence:** verificar status, datas de filings, contas em atraso, confirmation statement, charges e sinais formais de insolvência quando publicamente disponíveis.
7. **Evidência:** cada sinal deve apontar para fonte primária e data. Distinguir `CONFIRMADO`, `NÃO LOCALIZADO`, `NÃO APLICÁVEL` e `REVISÃO MANUAL`.
8. **Revisão humana:** nenhum indicador isolado deve gerar conclusão automática de crédito, fraude ou insolvência. Registrar contexto, divergências e próxima revisão.

## Campos e interpretação

- `company_status`: status declarado no registro na data da coleta.
- `accounts_overdue` e `confirmation_statement_overdue`: sinal de filing em atraso; conferir filing history e data de corte.
- `has_charges`: existência de charges registradas; não significa, por si só, inadimplência ou risco elevado.
- `has_insolvency_history`: preencher apenas com registro oficial identificável; descrever evento e situação atual.
- `officer_or_control_review`: revisar dados públicos de officers/PSC apenas quando pertinentes e necessários; evitar replicar dados pessoais em massa.
- `risk_flag` / `risk_reason`: classificação interna explicável, sempre ligada a evidência; não converter automaticamente em score de crédito.
- `verification_status`: `CONFIRMADO`, `NÃO LOCALIZADO`, `NÃO APLICÁVEL` ou `REVISÃO MANUAL`.

## Qualidade, segurança e limites

- Não preencher lacunas com estimativas nem fabricar empresas ou indicadores.
- Registered office não comprova estabelecimento operacional.
- Manter dados pessoais de officers/PSC fora do CSV de prospecção, salvo necessidade legítima, proporcional e documentada.
- Não armazenar API keys nos CSVs, código ou repositório; usar variáveis de ambiente localmente.
- Respeitar termos de uso, limites de API e regras de reutilização de cada fonte.
- Manter cópia bruta separada dos dados normalizados e documentar transformações.
- Dados públicos podem estar desatualizados ou ser corrigidos posteriormente.

## Estado desta entrega

- Disponibilidade pública verificada nas páginas oficiais citadas.
- Modelos CSV: vazios, somente cabeçalhos.
- Dados reais coletados: nenhum.
- Coletor automático/API e execução local: ainda não implementados nesta etapa.
- Para ativar a consulta API, é necessária chave Companies House em variável de ambiente.