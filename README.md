# Widget de Spotify, Relógio e Lembretes para o Notion

Widget estático em português do Brasil (HTML, CSS e JavaScript puros, sem servidor próprio), inspirado em uma central de controle compacta para publicação no **GitHub Pages** e incorporação no **Notion**.

## Recursos incluídos

- **Relógio 24h, data completa e fuso horário configurável** (`America/Sao_Paulo` por padrão, com troca de cidade/região pelo ícone de globo e atualização automática na virada do dia).
- **Player do Spotify oficial** com validação de links compartilháveis (faixas, álbuns, playlists, artistas, podcasts e episódios), prévia recolhida com capa e reprodução/pausa controlada pela IFrame API quando disponível, além de player oficial expandido e link **Abrir no Spotify**.
- **Central de tarefas (Bullet Journal)** com tarefas principais e subtarefas recuadas, marcação individual por coração vazado/preenchido com microanimação, barra de progresso das tarefas principais do dia (`X de Y tarefas concluídas`), adiamento para amanhã com indicador em seta, ícone de alerta em tarefas atrasadas, além de edição, arquivamento e exclusão com confirmação.
- **Personalização de cores por códigos HEX** (`#RGB` e `#RRGGBB`) com prévia em tempo real, aviso de baixo contraste, salvar, cancelar e restaurar cores originais.
- **Quatro opções de tamanho** (**Pequeno**, **Médio**, **Grande** e **Personalizado** com largura e altura manuais) nas configurações do globo, adaptando o layout automaticamente ao espaço disponível.

---

## Como publicar no GitHub Pages

1. Crie um novo repositório no GitHub (por exemplo, `notion-widget`).
2. Envie os arquivos deste diretório (`index.html`, `styles.css`, `app.js` e `README.md`) para o branch `main` do repositório:
   - Pela interface web do GitHub (`Add file` → `Upload files`) ou via Git no terminal.
3. No repositório do GitHub, abra **Settings** → **Pages**.
4. Em **Build and deployment**:
   - **Source**: selecione `Deploy from a branch`.
   - **Branch**: selecione `main` e a pasta `/ (root)`, depois clique em **Save**.
5. Aguarde cerca de 1 a 2 minutos até o GitHub exibir a URL pública no topo da página de **Pages** (algo como `https://seu-usuario.github.io/notion-widget/`).
6. Copie essa URL pública e abra em uma aba para confirmar que o widget carregou corretamente.

---

## Como incorporar no Notion

1. Abra a página do Notion onde deseja exibir o widget.
2. Digite `/embed` e escolha o bloco **Embed** (ou **Incorporar**).
3. Cole a URL pública do GitHub Pages (ex.: `https://seu-usuario.github.io/notion-widget/`) e clique em **Embed link**.
4. Aguarde o widget carregar dentro do bloco.

### Como redimensionar o bloco no Notion

- Passe o mouse sobre as bordas do bloco incorporado até aparecerem as alças laterais e inferior.
- Arraste as **alças laterais** para ajustar à largura da sua coluna no Notion (inclusive colunas estreitas ao lado de outros blocos).
- Arraste a **alça inferior** para aumentar a altura caso queira deixar o player do Spotify ou a lista de lembretes expandidos confortavelmente sem rolagem interna excessiva.
- O layout se adapta automaticamente à largura disponível do bloco e evita rolagem horizontal.

---

## Persistência de dados e alertas (importante)

- **Armazenamento local:** O link do Spotify, o tamanho do widget, o fuso horário selecionado, os lembretes e a paleta de cores personalizada são salvos localmente via `localStorage` no navegador ou aplicativo onde o widget está aberto.
- **Sem sincronização entre dispositivos:** Nesta versão não há servidor ou conta conectada; os dados ficam vinculados ao navegador/dispositivo usado.
- **Alertas dentro do widget:** Os avisos de lembretes vencidos aparecem destacados diretamente no cartão de lembretes enquanto o widget estiver aberto e são recalculados automaticamente ao reabrir a página ou voltar para a aba.
- **Bloqueio em ambientes incorporados:** Caso o navegador ou aplicativo do Notion restrinja o armazenamento local de terceiros dentro de iframes, o widget exibirá um aviso no topo informando que as alterações funcionam apenas na sessão atual.
