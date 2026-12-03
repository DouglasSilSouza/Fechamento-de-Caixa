# Fechamento de Caixa

Aplicação web estática para controle e conferência de fechamento de caixa de eventos/baladas (controle de pulseiras, tamanhos PP–GG, copos e conciliação de pagamentos).

## Funcionalidades

- **Configuração de Preços Unitários**: permite cadastrar valores para `PP`, `P`, `M`, `G`, `GG` e `Copos` (ou apenas tamanhos / apenas copos), com máscara monetária sem limite de valor e persistência no navegador (`localStorage`).
- **Controle de Estoque e Vendas em Tempo Real**: calcula automaticamente quantidades restantes e subtotais por item, impedindo vendas maiores que o estoque adquirido.
- **Conferência de Pulseiras**: valida em tempo real se a quantidade de **Pulseiras vendidas** coincide com a soma de **itens vendidos de PP, P, M, G e GG** (Copos ficam à parte).
- **Conciliação Financeira**: soma os recebimentos em **Cartão de Crédito**, **Cartão de Débito**, **PIX** e **Dinheiro** e compara com o **Total Vendido**, indicando fechamento exato, sobra ou falta.
- **Exportação de Relatório**:
  - Cópia de resumo formatado para envio no **WhatsApp**
  - Impressão ou exportação em **PDF** com layout dedicado (`@media print`)

## Tecnologias Utilizadas

- **HTML5** e **CSS3** (layout responsivo em CSS Grid)
- **JavaScript (ES Modules)** sem dependência de jQuery
- **Bootstrap 5.3** e **Bootstrap Icons**
- **SweetAlert2**

## Como executar localmente

Como o projeto utiliza módulos ES (`<script type="module">`), abra-o por um servidor HTTP local (por exemplo, Live Server no VS Code ou Python):

```bash
python -m http.server 8000
```

Depois, acesse `http://localhost:8000` no navegador.
