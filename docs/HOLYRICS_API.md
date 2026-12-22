# Contrato do Holyrics

Fonte clonada e consultada em português, [API-Server 3ab96d2](https://github.com/holyrics/API-Server/blob/3ab96d2e28fe965f0d788ea1a89f4dcd527ed2d2/README.md). Em bancada com Holyrics 2.30.0 x64 na porta 8091, o Motion registrou o slide 2 de 15 em modo real com letra visível. O operador confirmou a sincronização no navegador. Não foram armazenados token, letra ou resposta bruta no projeto.

## Leituras implementadas

POST local para `http://127.0.0.1:PORTA/api/AÇÃO?token=...` com Content-Type application/json. O administrador cria o token em Arquivo > Configurações > API Server > Gerenciar permissões. Limitar às quatro ações de leitura abaixo. Conferir agrupamento e nomes das permissões na versão instalada. A URL contém o segredo por especificação, portanto não exportar logs de rede. A alternativa de autenticação por sessão e hash não foi implementada.

| Ação | Corpo | Contrato |
| --- | --- | --- |
| [GetCurrentPresentation](https://github.com/holyrics/API-Server#getcurrentpresentation) | `{"include_slides":true}` | v2.19+, índice e tipo de slide desde 2.20, lista desde 2.21. Espera status ok e data nulo ou objeto. Não solicita comentários nem imagens. |
| [GetF8, GetF9, GetF10](https://github.com/holyrics/API-Server#getf8) | `{}` para cada ação | v2.19+, data booleano. Consultados em paralelo apenas para música elegível. Qualquer sinal ativo, falha ou flag inválida retira a letra. As leituras não são atômicas. |

O identificador é data.id. O exemplo também contém song_id, ausente da tabela, sem garantia de equivalência ao ID do catálogo. O título vem de name. Apenas type song e slide_type default com texto atual não vazio entram em cena. wallpaper, blank, black e final_slide saem. verse, text, audio, image, announcement, automatic_presentation, quick_presentation e tipos desconhecidos também saem. Versículos não oferecem a lista.

O índice slide_number começa em 1. Cada [PresentationSlideInfo](https://github.com/holyrics/API-Server#presentation-slide-info) traz number, text e theme_id, além de campos opcionais. A prova exige números únicos de 1 a total_slides, ordena pelo número e conserva as quebras internas. A lista corresponde à apresentação. [GetSong](https://github.com/holyrics/API-Server#getsong) recebe id e pode recuperar a letra cadastrada, cuja sequência pode diferir. Por isso não é usada para inferir a ordem.

## Limites e pesquisa complementar

Na Fase 3, a conexão direta em 127.0.0.1 testa as quatro ações mesmo sem apresentação. GetThemes é uma leitura adicional e opcional. A importação busca o tema indicado pelo theme_id do slide de mesmo número. O acompanhamento usa um cache atualizado em segundo plano a cada 30 s durante músicas, com retorno ao perfil local se o tema faltar. Um primeiro slide pode usar o perfil enquanto a lista carrega.

A conversão aceita fonte disponível no Windows, negrito, cor RGB hexadecimal, alinhamento horizontal simples, tamanho e espaçamento aproximados e fundo sólido RGB. Não há equivalência garantida para itálico, margens, efeitos, ajustes por saída ou identificadores de mídia. A associação foi verificada com dados sintéticos. A saída real por tela precisa de validação.

- Vídeo não consta entre os tipos de GetCurrentPresentation. GetMediaPlayerInfo informa mídia, caminho e execução, sem garantir qual saída está coberta. Testar a reprodução simultânea com uma música. O botão Vídeo apenas simula a retirada da letra. Também verificar ocultação independente de F8/F9/F10, alertas e slides especiais fora da lista.
- [Trigger Item](https://github.com/holyrics/API-Server#trigger-item) documenta callbacks JavaScript internos para any_song_slide, any_song, any_video, fechamentos e modificadores. GetTriggers consulta configurações. Não foi identificado um stream externo equivalente no API Server. Investigar em bancada uma notificação local por gatilho configurado pelo administrador, seguida de releitura e reconciliação periódica. A prova não instala scripts. ETag aparece desde 2.25, ainda sem validação de invalidação por slide.
- [GetCurrentBackground](https://github.com/holyrics/API-Server#getcurrentbackground) desde 2.19 e GetCurrentTheme desde 2.22 retornam metadados. [GetThemes](https://github.com/holyrics/API-Server#getthemes) desde 2.27 permite investigar associação por theme_id ao [Theme](https://github.com/holyrics/API-Server#theme), com nome, peso booleano, itálico, tamanho relativo à altura, cor, espaçamento, alinhamento, efeitos e fundo por tipo e referência. Validar substituições por slide, tela e música. GetDisplaySettings informa configurações por tela.
- GetImage e GetVideo documentam metadados e miniaturas. Uma referência de biblioteca ou preview não assegura acesso à mídia original em resolução plena. Não consultar pastas internas. Avaliar perfis locais se a reprodução fiel for inviável. A prévia atual usa estilo próprio.
