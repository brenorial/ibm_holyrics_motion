# Arquitetura e diagnóstico

## Origem

Foi clonado [propresenter-lyrics em c09d4aa](https://github.com/JoshNassar94/propresenter-lyrics/tree/c09d4aa81946ed2a892b86f9f48b26433782faa3). A base web usa JavaScript, DOM e CSS, sem compilação. A [licença MIT de Josh Nassar](../third-party/propresenter-lyrics-LICENSE.txt) acompanha as adaptações.

| Parte original | Função e decisão |
| --- | --- |
| index.html e config.js | O processamento de grupos, arranjos, índices e texto ao vivo precede goTo e layout. Foram extraídos layout, spacePoint, spaceTransform, place3d e regras CSS. O estágio agora é relativo à prévia e o bloco ativo cabe na altura disponível. |
| Fonte ProPresenter em index.html | Descobre versão, lê apresentação ativa, apresentação por UUID, índice e texto. Combina stream de /v1/status/updates com polling de segurança. Substituída pelo adaptador de leitura da API local. |
| serve.mjs e settings.html | Servidor Node, proxy, persistência, transmissão de ajustes e editor com prévia. No Motion, o editor usa IPC no Electron e o servidor HTTP expõe somente leituras. |
| mock-data.js, tools/fake-propresenter.mjs e test-songs | Reproduzem o domínio ProPresenter. Substituídos por eventos manuais e respostas sintéticas do contrato Holyrics. |
| ndi-sender | Electron 45, @electron/packager 20 e koffi 3, captura offscreen, caminhos de bitmap e IOSurface, worker, biblioteca NDI, ferramenta de diagnóstico e empacotamento. Nenhum deles integra o runtime desta fase. |

## Caminho dos dados

- desktop/connection.cjs escolhe entre o adaptador direto e o servidor de prévia. Na conexão direta, o processo principal do Electron lê o token protegido, consulta o Holyrics e associa os temas opcionais por ID. O renderizador da projeção recebe o estilo e os blocos de texto.
- src/server.js serve uma lista fechada de arquivos e GET /state em loopback. Uma leitura pendente é compartilhada. Cada cliente solicita a próxima amostra somente após terminar a anterior. As consultas cessam quando nenhum navegador ou painel usa esse servidor.
- src/holyrics.js mantém o segredo fora do navegador e rejeita redirecionamentos. public/state.js contém as funções puras comuns aos dois modos. public/mock.js só recebe comandos na simulação.
- public/app.js distingue carga, avanço, retorno, alteração de título, limpeza e estado inalterado. public/layout.js e layout.css conservam as transformações do original. O texto entra por textContent. Não há relógio de avanço.
- Um erro limpa os blocos. O prazo da rodada da API é 1 s, o da requisição da prévia é 1,8 s. A prévia também expira o estado após intervalo + 2 s. Esses limites dependem da execução do navegador. Uma página congelada exige supervisão externa na próxima fase.

## Saída experimental da Fase 2

Em bancada, seis janelas do Holyrics com prioridade máxima ficaram acima do Motion. A saída agora usa [moveTop](https://www.electronjs.org/docs/latest/api/browser-window#winmovetop) após a confirmação do quadro e nas leituras válidas do mesmo slide já exibido, sem pedir foco ou reiniciar a animação. O Windows confirmou a janela acima das seis na tela secundária de 1080 × 1920. Ainda é preciso verificar visualmente transições e mídias concorrentes.

O [plugin HTTP](https://holyrics.com.br/tips/features.html) serve o conteúdo a navegadores e há [saídas HTML](https://holyrics.com.br/tips/image_multiple_screens.html). O [item de site em tela cheia](https://holyrics.com.br/tips/fullscreen_website.html) abre Edge ou Chrome separadamente no Windows. Não foi confirmado um ponto de extensão para inserir o DOM animado diretamente no compositor da tela pública e preservar o avanço normal.

A alternativa em ensaio usa Electron e o mesmo motor CSS. desktop/main.cjs consulta o servidor em loopback, rejeita simulação e envia apenas blocos válidos ao renderizador isolado. A janela sem bordas ocupa os limites da tela selecionada, ignora cliques e usa [showInactive](https://www.electronjs.org/docs/latest/api/browser-window#winshowinactive) após confirmação do renderizador. A bandeja permite desativar a saída sem atalhos globais. O fundo opaco evita letras duplicadas, mas pode cobrir mídias simultâneas. A exibição do cursor sobre uma janela que ignora o mouse também depende do aplicativo abaixo.

desktop/output.js invalida confirmações atrasadas e exige leitura recente, área correta e sinais do renderizador. O supervisor Node em desktop/launch.cjs encerra o Electron após 3,5 s sem sinal do processo principal, com tolerância inicial de 15 s. Nada modifica a projeção convencional. O servidor local deve ser iniciado em ambiente confiável, pois a comunicação local entre processos não autentica a identidade do servidor da porta 4173.
