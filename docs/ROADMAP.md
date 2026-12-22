# Plano e critérios de saída

1. **Sincronização básica validada.** O operador confirmou o funcionamento da prévia no navegador com Holyrics 2.30.0 x64. Ainda faltam ensaios específicos de vídeo simultâneo, desconexão real e carga prolongada antes do uso público.
2. **Projeção em ensaio.** Sobreposição confirmada em monitor secundário de 1080 × 1920. Validar foco, cursor, mídia simultânea, escalas de DPI, reconexão física e supervisor em falha real. Manter a investigação de integração nativa.
3. **Personalização em ensaio.** Editor, perfis, movimentos, projeção e conexão direta implementados. Confirmar GetThemes, substituições por tela e desempenho na instalação real. Os testes de temas e credenciais usaram uma API sintética.
4. **Distribuição.** Faltam instalador Windows, inicialização opcional, diagnóstico sem segredos e ensaio integral offline antes do uso público. A bandeja e o armazenamento protegido já integram o aplicativo.

## Bancada com Holyrics no Windows

- Registrar versão, permissões e latência observada sem token nem letras. Conferir numeração com títulos, blanks, repetições, edição, saltos, acentos e músicas extensas. Comparar a ordem projetada com a prévia.
- Avançar, retornar e mudar de música só pelo Holyrics. Verificar slides idênticos, pausa longa sem reinício e agrupamento de frases. Confirmar que nenhuma letra antiga permanece ao sair.
- Testar F8/F9/F10, ocultação de texto, encerramento, versículo, imagem, anúncio, texto rápido, vídeo isolado e vídeo sobre música, alertas e retorno. Se a API mantiver a música enquanto outro conteúdo está em primeiro plano, bloquear o uso público até resolver a detecção.
- Interromper e reiniciar o API Server e o servidor da prévia, testar permissão insuficiente e comparar desempenho com e sem consultas. Medir CPU, RAM, GPU e latência por pelo menos 30 minutos, incluindo trocas rápidas e vídeo. Ajustar intervalo de consulta.

## Segundo monitor e painel físico nas fases futuras

Conferir foco e atalhos no monitor principal, resolução nativa, leitura à distância, escala do Windows, reconexão HDMI e troca de monitor principal. Interromper renderizador, processo supervisor e integração de forma controlada. Exigir retorno automático da projeção original sem letras duplicadas. Registrar tempo de recuperação e consumo dos processos completos.
