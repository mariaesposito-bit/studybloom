# StudyBloom

Caderno digital para organizar a rotina de estudos: tarefas, calendário de entregas, cronômetro de foco, metas da semana e anotações.
Feito com **HTML, CSS e JavaScript próprios**, sem frameworks, bibliotecas ou templates.

- **Disciplina:** Introdução ao Desenvolvimento Web (UNEMAT, 2026.2, T01)
- **Público:** estudantes universitários que querem organizar prazos e tempo de estudo
- **Objetivo:** reunir em uma página só tudo o que a pessoa precisa para planejar a semana, sem criar conta

## Integrante e contribuição

| Integrante | Contribuição |
|---|---|
| Maria Eduarda Esposito | Projeto individual: identidade visual, HTML semântico, CSS (Flexbox, Grid, responsividade, impressão) e JavaScript (tarefas, filtros, calendário, cronômetro, metas, anotações e tema). |

## Como abrir o website

1. Baixe ou clone este repositório, mantendo as pastas `css/`, `js/` e `img/` ao lado do `index.html`.
2. Abra o arquivo `index.html` em qualquer navegador (duplo clique). Não precisa de servidor.
3. Opcional: use a extensão Live Server do VS Code.

> As fontes (Playfair Display, DM Sans e Caveat) vêm do Google Fonts. Sem internet o site continua funcionando, com fontes padrão do sistema.

## Estrutura

```
index.html      página única com todas as seções
css/style.css   estilos (tema claro e escuro, responsivo e impressão)
js/script.js    funcionalidades
img/flor.svg    ilustração usada no site e como ícone
```

## Funcionalidade principal em JavaScript

**Gerenciador de tarefas:** o visitante cadastra tarefas (nome, matéria e data), marca como concluídas, exclui e filtra por situação e por matéria. A lista, o resumo da semana, os contadores por matéria e o calendário são atualizados na hora.
O formulário valida campos vazios, textos só com espaços, matéria ou data ausentes e tarefas repetidas, e mostra a mensagem de erro na própria página.

Outras interações: calendário mensal com dias que têm tarefa, cronômetro de foco (25 min) e pausa (5 min), metas da semana, bloco de anotações em post-its, nome personalizado e tema claro/escuro com indicação do estado. Os dados ficam salvos no navegador (`localStorage`).

## Como cada critério do enunciado foi atendido

**HTML:** `header`, `nav`, `main`, `section`, `article`, `footer`; um único `h1` e títulos em ordem; links do menu para as seções; `label` em todos os campos; `alt` na imagem.

**CSS:** arquivo externo; seletores de elemento, classe, combinadores (`.site-nav a`, `.counts > div`) e de atributo (`input[type="checkbox"]`, `[aria-pressed="true"]`); `box-sizing: border-box`; Flexbox (menu, filtros, linhas de formulário, tarefas); Grid (matérias, resumo, formulários, calendário, ferramentas, anotações); media queries em 1100px, 720px e 440px; `:hover`, `:focus` e `:focus-visible`; pseudoelementos `::before` e `::after` (fita adesiva, aba das pastas, contador do calendário); `position: fixed` no menu lateral e `absolute` nas fitas; `@media print` que oculta o menu.

## Teste rápido

Abra o site em 360px e em 1280px (F12, modo dispositivo), passe o mouse e use a tecla Tab nos botões, e use Ctrl + P para ver a impressão sem o menu.
