# Holyrics Motion

Letras animadas para o painel de LED da Igreja Batista Memorial. O operador escolhe a música, avança e volta **somente no Holyrics**. O Motion lê a apresentação local e exibe cada slide como um bloco, com destaque para o trecho atual e contexto dos anteriores e seguintes.

**Windows x64 · Node.js ≥ 22.12 · Electron · API local do Holyrics**

[Instalação](docs/INSTALLATION.md) · [Arquitetura](docs/ARCHITECTURE.md) · [Contrato da API](docs/HOLYRICS_API.md) · [Diagnóstico](docs/TROUBLESHOOTING.md) · [Plano de validação](docs/ROADMAP.md)

![Editor do Holyrics Motion com perfis visuais, prévia vertical e controles de transição](docs/editor.png)

*Editor com dados de demonstração. A prévia acompanha a proporção do monitor selecionado.*

> [!IMPORTANT]
> **Em ensaio.** A sincronização e a sobreposição no segundo monitor foram verificadas com Holyrics 2.30.0 x64. A camada do Motion é opaca. Se o Holyrics continuar informando uma música enquanto exibe um vídeo ou alerta, o Motion poderá cobrir esse conteúdo. Valide o cenário no equipamento de destino antes do uso público. Para retirar a camada imediatamente, escolha **Ocultar agora** na bandeja do Windows.

## Executar

Escolha o caminho de acordo com o que deseja testar. Execute os comandos na raiz do repositório, no Git Bash. No PowerShell, use `npm.cmd` se a execução de `npm.ps1` estiver bloqueada.

### Experimentar sem Holyrics

Com Node.js instalado, o simulador pode ser executado sem baixar o Electron.

```bash
npm start
```

Abra [127.0.0.1:4173](http://127.0.0.1:4173/). Avance até o refrão repetido, volte um slide e simule tela preta, desconexão e retomada. A janela de projeção recusa os dados do simulador. Encerre o servidor com **Ctrl+C** antes de reutilizar a porta.

### Projetar no segundo monitor

Use o Windows em modo **Estender**, com a tela do operador definida como principal. Na primeira preparação, faça o download das dependências e do binário do Electron com acesso à internet. Depois, a operação é local e dispensa OBS, NDI e ProPresenter.

```bash
git clone https://github.com/brenorial/ibm_holyrics_motion.git
cd ibm_holyrics_motion
npm ci
npm run check:painel
npm run painel -- --editor
```

Se já estiver na pasta do projeto, comece em `npm ci`. Feche o Motion antes de reinstalar as dependências. O comando de verificação usa janelas ocultas e dados sintéticos.

1. **Habilite a leitura.** No Holyrics, acesse **Arquivo → Configurações → API Server → Gerenciar permissões**. Crie um token dedicado com acesso a `GetCurrentPresentation`, `GetF8`, `GetF9` e `GetF10`.
2. **Conecte o aplicativo.** Na barra superior do Motion, abra **Conexão**, informe a porta do API Server e o token, clique em **Testar** e depois em **Salvar conexão direta**. Esse modo dispensa a página do navegador e o servidor da porta 4173.
3. **Prepare o visual.** Duplique um perfil, ajuste **Visual** e **Movimento** e use as setas da prévia para comparar os slides. **Salvar perfis e aplicar** grava a coleção e seleciona o perfil para a saída.
4. **Escolha a tela.** Em **Projeção**, confirme a resolução do monitor secundário. Com a projeção desligada e o painel livre, use **Testar no painel por 5 s**. A tela principal fica bloqueada.
5. **Valide a sincronização.** Ative a projeção e apresente uma música pelo Holyrics. Confira avanço, retorno, troca de música, F10, versículo e encerramento. O indicador de conexão sozinho não confirma a sincronização.

Para reabrir a interface, clique com o botão direito no ícone da bandeja e selecione **Configurações e perfis…**. A projeção começa desligada por padrão.

## Como a aplicação decide o que exibir

```mermaid
flowchart LR
    H[Holyrics API Server] -->|POST de leitura| A[Adaptador local]
    A --> N[Validar e ordenar slides]
    N --> D{Música visível?}
    D -->|Sim| S[Comparar estado]
    S -->|Mesmo slide| K[Manter quadro]
    S -->|Avanço ou retorno| R[Animar transição]
    S -->|Nova música ou edição| L[Recarregar blocos]
    D -->|Não| X[Ocultar janela]
    F[Falha ou estado expirado] --> X
```

A integração consulta a API após cada resposta, com intervalo padrão de 250 ms. Esse intervalo não representa a latência total. Para uma música elegível, o adaptador consulta os três modificadores de tela em paralelo. As leituras podem refletir instantes diferentes.

| Entrada | Regra aplicada |
| --- | --- |
| Lista de slides | Exige números únicos de 1 a `total_slides` e preserva as quebras de linha de cada bloco. |
| Refrões idênticos | A posição vem de `slide_number`. Duas ocorrências com o mesmo texto permanecem distintas. |
| Estado inalterado | Mantém o quadro e renova a validade da leitura sem reiniciar o movimento. |
| Versículo, imagem, aviso ou tipo desconhecido | Oculta a janela para liberar a apresentação original. |
| F8, F9, F10, slide especial, vazio ou encerramento | Retira as letras animadas. |
| API indisponível, resposta inconsistente ou renderização sem confirmação | Retira a camada. A retomada exige uma nova leitura válida e confirmação do renderizador. |

O Motion não altera músicas, playlists ou o banco de dados do Holyrics. A projeção usa uma janela sem bordas e sem foco sobre a saída convencional. O [documento de arquitetura](docs/ARCHITECTURE.md) detalha a supervisão dos processos e os limites dessa abordagem.

## Perfis e temas

Há cinco modelos iniciais além de **Meu painel**, que conserva o visual local anterior. Cada perfil reúne tipografia, fundo, movimento, quantidade de slides visíveis, opacidade e desfoque.

| Perfil | Característica |
| --- | --- |
| Minimalista | Fundo escuro, sem trechos anteriores e com um próximo trecho. |
| Cinematográfico | Movimento em espaço 3D e gradiente frio. |
| Candlelight | Tipografia serifada, tons quentes e transição lenta. |
| Apple Music Style | Coluna alinhada à esquerda, peso alto e desfoque progressivo. |
| Clássico | Apenas o slide atual, sem animação, em fundo preto. |

A lista de slides requer Holyrics **2.21 ou superior**. A importação e o acompanhamento opcional dos temas exigem **2.27 ou superior** e permissão adicional para `GetThemes`. A associação por `theme_id` foi testada com respostas sintéticas. A fidelidade do tema por tela ainda precisa de validação real. Referências de imagem e vídeo da biblioteca não substituem automaticamente arquivos locais.

## Configuração e dados locais

| Recurso | Local ou parâmetro | Observação |
| --- | --- | --- |
| Perfis | `%APPDATA%\Holyrics Motion\visual.json` | Guarda referências aos arquivos de mídia. Mover um arquivo pode invalidar o fundo. |
| Saída | `%APPDATA%\Holyrics Motion\monitor.json` | Guarda o identificador da tela selecionada. |
| Conexão direta | `%APPDATA%\Holyrics Motion\connection.json` | Token protegido pelo `safeStorage` do Electron no Windows. |
| Servidor opcional | `127.0.0.1:4173` | Atende a prévia do navegador e o modo alternativo de conexão. |
| Intervalo do servidor | `MOTION_POLL_MS` | De 100 a 2000 ms. O modo direto usa 250 ms. |

A proteção do Windows não isola o token de todos os programas executados pela mesma conta. A API recebe o token na URL. Evite registrar URLs completas, compartilhar capturas com credenciais ou encaminhar a porta local. Revogue tokens expostos no Holyrics. O [guia de instalação](docs/INSTALLATION.md) explica como usar o servidor alternativo com entrada mascarada.

## Desenvolvimento e verificação

| Comando | O que verifica ou inicia |
| --- | --- |
| `npm test` | Contrato HTTP, normalização, repetição, recuperação, perfis, temas, vídeo e decisões de projeção. |
| `npm run check:painel` | Electron em perfil isolado, credencial sintética, edição de perfis, animação 3D, menus e geometria da tela. |
| `npm run painel` | Aplicativo na bandeja com a projeção desligada. |
| `npm run painel -- --activate` | Retoma a saída salva se a tela ainda for elegível. Uma música ativa pode aparecer imediatamente. |
| `bash tools/iniciar.sh` | Servidor em modo real no Git Bash. Usa a porta 8091 da API por padrão e solicita o token sem eco. |

Os roteiros opcionais `tools/check-api.cjs` e `tools/check-preview.cjs` requerem Playwright e Edge. O primeiro precisa da porta 4173 livre. O segundo espera o simulador em execução. Para validar perda de monitor, foco, consumo de recursos e mídia concorrente, siga o [roteiro de bancada](docs/ROADMAP.md).

## Créditos

O motor visual adapta o layout e as transformações de [propresenter-lyrics](https://github.com/JoshNassar94/propresenter-lyrics), de Josh Nassar. O [aviso de licença MIT do projeto original](third-party/propresenter-lyrics-LICENSE.txt) acompanha o código. O adaptador segue o [contrato oficial do Holyrics API Server](https://github.com/holyrics/API-Server).
