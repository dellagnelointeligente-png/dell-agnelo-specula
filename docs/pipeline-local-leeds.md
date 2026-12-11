# Pipeline local de prospecção e due diligence — Leeds

## Objetivo

Preparar uma ingestão local, reproduzível e baseada em fontes oficiais para identificar empresas registradas ou com presença territorial em Leeds, Reino Unido. Os CSVs em `data/templates/` são modelos vazios: não contêm empresas, indicadores ou resultados inventados.

## Recorte geográfico

- Área principal: Leeds metropolitan district / local authority.
- Código geográfico ONS: `E08000035`.
- Regra de inclusão: priorizar empresas cujo endereço registrado ou evidência territorial verificável esteja em Leeds. Não confundir endereço de registered office com prova de operação física.
- Guardar postcode e código geográfico original; não inferir localização apenas pelo nome da empresa.

## Fontes oficiais e acesso público

1. **Companies House — Find and update company information**  
   https://find-and-update.company-information.service.gov.uk/  
   Consulta pública de registros empresariais, status, datas societárias, SIC, filings, officers e charges conforme a disponibilidade do registro.

2. **Companies House — API**  
   https://developer.company-information.service.gov.uk/  
   API oficial. Acesso programático exige credenciais de API; respeitar limites, termos e campos disponibilizados.

3. **Companies House — bulk data products**  
   https://download.companieshouse.gov.uk/en_output.html  
   Arquivos públicos para ingestão em lote. Conferir o conteúdo e a periodicidade de cada produto antes de definir cobertura.

4. **ONS Open Geography Portal**  
   https://geoportal.statistics.gov.uk/  
   Limites e códigos geográficos oficiais. Usar para validar a geografia, não como fonte de cadastro de empresas.

5. **ONS Data / API**  
   https://www.ons.gov.uk/  
   Indicadores territoriais e estatísticos. Selecionar somente tabelas com geografia, período, unidade e metodologia identificáveis.

## Arquivos de ingestão

| Arquivo | Finalidade |
|---|---|
| `data/templates/companies_house_leeds.csv` | Registro empresarial e campos públicos da Companies House |
| `data/templates/ons_leeds_indicators.csv` | Indicadores territoriais do ONS, com unidade e período |
| `data/templates/leeds_due_diligence.csv` | Consolidação de evidências e revisão de due diligence |

## Fluxo recomendado

1. **Coleta**: baixar ou consultar dados diretamente das fontes oficiais. Registrar URL de origem, dataset, data/hora UTC e versão ou data de publicação.
2. **Normalização**: preservar o identificador oficial `company_number`; normalizar postcodes sem apagar o valor original; manter SIC como código e descrição separáveis.
3. **Filtro geográfico**: filtrar por Leeds usando postcode/endereço e validar a correspondência com a geografia ONS `E08000035`. Registrar casos ambíguos para revisão manual.
4. **Enriquecimento territorial**: associar indicadores ONS por código geográfico e período. Não atribuir um indicador agregado a uma empresa como se fosse dado financeiro individual.
5. **Due diligence**: verificar status, datas de filings, contas em atraso, confirmation statement, charges e sinais formais de insolvência, quando publicamente disponíveis.
6. **Evidência**: cada sinal deve apontar para uma fonte primária e uma data. Distinguir `CONFIRMADO`, `NÃO LOCALIZADO`, `NÃO APLICÁVEL` e `REVISÃO MANUAL`.
7. **Revisão humana**: nenhum indicador isolado deve gerar conclusão automática de crédito, fraude ou insolvência. Registrar contexto, divergências e data da próxima revisão.

## Campos de due diligence e interpretação

- **company_status**: status declarado no registro Companies House na data da coleta.
- **accounts_overdue / confirmation_statement_overdue**: sinal de filing em atraso; verificar a página de filing history e a data de corte.
- **has_charges**: existência de charges registradas; não significa, por si só, inadimplência ou risco elevado.
- **has_insolvency_history**: usar apenas quando houver registro oficial identificável; descrever o evento e a situação atual na evidência.
- **officer_or_control_review**: revisão de informações públicas de officers e persons with significant control, quando pertinentes. Não coletar dados pessoais além do necessário.
- **risk_flag / risk_reason**: classificação interna explicável, acompanhada de evidência. Não converter automaticamente em score de crédito.
- **verification_status**: usar `CONFIRMADO`, `NÃO LOCALIZADO`, `NÃO APLICÁVEL` ou `REVISÃO MANUAL`.

## Regras de qualidade e proteção

- Não preencher lacunas com estimativas nem fabricar empresas ou indicadores.
- Não tratar registered office como estabelecimento operacional sem evidência adicional.
- Manter dados pessoais de officers/PSC fora do CSV de prospecção, salvo necessidade legítima, proporcional e documentada.
- Não armazenar credenciais de API nos CSVs, no código ou no repositório. Usar variáveis de ambiente em execução local.
- Respeitar termos de uso, limites de API e regras de reutilização de cada fonte.
- Manter cópia bruta separada dos dados normalizados; documentar transformações.
- Registrar data de atualização. Dados públicos podem estar desatualizados ou ser corrigidos posteriormente.

## Estado desta entrega

- Modelos CSV: vazios, somente cabeçalhos.
- Dados reais coletados: nenhum.
- Integração automática/API: não implementada nesta etapa.
- Execução local: requer implementação do coletor e configuração segura das credenciais da Companies House API, se usada.
