# Diagnóstico da prévia

| Sintoma | Verificação |
| --- | --- |
| EADDRINUSE | A porta 4173 já está ocupada. Encerre a outra instância do Motion com Ctrl+C. |
| HTTP 403 na página | Abra exatamente http://127.0.0.1:4173/ . O servidor restringe o cabeçalho Host. |
| HTTP 401 ou 403 dentro da prévia | Confira token e autorização para as quatro consultas. Não compartilhe a URL da API. |
| API indisponível ou resposta inválida | Confira porta do API Server local, permissões e tempo de resposta. A consulta recomeça automaticamente. |
| Apresentação incompleta ou slides inválidos | Verifique versão 2.21+, total, IDs, lista e numeração. A prévia evita adivinhar um trecho. |
| Sem letra | Verifique o tipo de conteúdo, F8, F9, F10, slide final ou vazio. No simulador clique Retomar. |
| Prévia indisponível | Verifique o processo Node e recarregue a página. Mantenha o painel sob controle do Holyrics. |
| Animação lenta ou difícil de ler | Use Coluna. Confira aceleração gráfica, escala e dimensões da janela. Compare o consumo com a prévia fechada. |

### Vídeo de fundo em loop

O player mantém a última imagem no canvas enquanto o vídeo busca o início. Não remove quadros escuros gravados no arquivo. Para diagnosticar um clipe curto, já salvo como fundo e com movimento nas viradas, execute no PowerShell `.\node_modules\.bin\electron.cmd desktop/main.cjs --check --video`. A janela de teste usa renderização fora da tela e mede o brilho do canvas perto de duas viradas, com limite de 60 segundos. O teste não captura o sinal físico do painel. Verifique também se as letras somem junto com o vídeo durante a falha.

Em qualquer divergência, feche a prévia e registre apenas versão, tipo do item, tipo e número do slide, total e comportamento observado.
