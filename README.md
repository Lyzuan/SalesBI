# Sales BI — Gestão Comercial

Aplicação web para registro diário de vendas, análise de desempenho comercial (BI), gestão de metas e exportação de relatórios executivos (Excel, CSV e PDF).

## Funcionalidades

- **Dashboard BI:** 8 indicadores principais e 6 gráficos interativos com filtros globais de período (hoje, ontem, semana, mês atual/anterior, últimos 30 dias, ano atual e personalizado).
- **Lançamento diário:** cadastro rápido de Orçamentos, Store+ e Loja Física com máscara em reais (R$), validação de valores não negativos e prevenção de duplicidade por loja e data.
- **Histórico:** tabela pesquisável, ordenável e paginada com edição e exclusão com confirmação.
- **Análises BI:** ticket médio por modalidade, composição diária, desempenho por dia da semana e comparativo mensal (MoM).
- **Metas comerciais:** cadastro de metas mensais, percentual de atingimento e projeção estimada de fechamento.
- **Relatórios e exportação:**
  - Excel (`.xlsx`) com 7 abas e fórmulas universais compatíveis com Microsoft Excel e Google Planilhas.
  - CSV (`.csv`) em UTF-8.
  - PDF gerencial com indicadores, gráficos vetoriais e resumo executivo.
- **Controle de acesso (RBAC):** autenticação via Google com e-mails autorizados e três perfis (**Administrador**, **Lojista** e **Visualizador**).
- **Modo demonstração isolado:** dados sintéticos em memória para testes, separados da base oficial.

## Tecnologias (planos gratuitos)

- React, TypeScript, Vite e Tailwind CSS
- React Router, Recharts e Lucide React
- ExcelJS, jsPDF e jspdf-autotable
- Firebase Authentication e Cloud Firestore

## Segurança

- Nenhuma chave privada (`service_role`), senha ou dado comercial real é versionado neste repositório.
- Os arquivos `firestore.rules`, `firebase-applet-config.json` e `.env*` locais são ignorados no `.gitignore`.
- Toda leitura e gravação é validada diretamente pelas regras de segurança do Firestore com verificação de e-mail autenticado pelo Google.
- Ao publicar em domínio externo (ex.: Vercel Hobby), configure as variáveis `VITE_FIREBASE_*` (listadas em `.env.example`), adicione o domínio em **Firebase Authentication → Settings → Authorized domains** e restrinja a chave web por HTTP referrer no Google Cloud Console.

## Desenvolvimento local

```bash
npm install
npm run dev
```

## Build de produção

```bash
npm run build
```
