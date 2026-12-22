# Execução no Windows

Use Node.js 22.12 ou superior. Abra o PowerShell ou o Git Bash na pasta do projeto. O simulador usa apenas o Node e o navegador. Para o aplicativo desktop, execute `npm ci` e `npm run check:painel` com acesso à internet antes de operar offline.

## Simulador

Execute `npm.cmd start` e acesse [a prévia](http://127.0.0.1:4173/). Use Próximo e Anterior, troque a música e teste os estados de interrupção. Retomar restaura o slide selecionado. Feche o servidor com Ctrl+C antes de trocar de modo.

## Leitura do Holyrics em bancada

No Git Bash, com a API configurada na porta 8091 e as permissões abaixo, execute `bash tools/iniciar.sh` na raiz do projeto. Cole somente o token quando solicitado e pressione Enter. Para outra porta, use por exemplo `HOLYRICS_PORT=8092 bash tools/iniciar.sh`. O procedimento em PowerShell é uma alternativa.

1. Use Holyrics 2.21+ na mesma máquina. Habilite o API Server, confira sua porta e crie um token dedicado às quatro leituras de [HOLYRICS_API.md](HOLYRICS_API.md). Não use a porta 4173 do simulador.
2. Execute o bloco abaixo no PowerShell. A entrada mascarada evita gravar o valor literal no histórico. O token permanece em memória e no ambiente do processo durante a execução. Use uma conta local confiável.
3. Abra [a prévia](http://127.0.0.1:4173/) no monitor do operador. Confira o indicador API local. Ele identifica o modo escolhido. A primeira letra válida confirma que houve uma leitura. Controle tudo pelo Holyrics e termine com Ctrl+C.

```powershell
$env:HOLYRICS_PORT = Read-Host 'Porta do API Server'
$secret = Read-Host 'Token de leitura' -AsSecureString
try {
    $env:HOLYRICS_TOKEN = [System.Net.NetworkCredential]::new('', $secret).Password
    node src/server.js --live
} finally {
    Remove-Item Env:HOLYRICS_TOKEN -ErrorAction SilentlyContinue
    $secret.Dispose()
}
```

Opcionalmente defina `$env:MOTION_POLL_MS = '500'` antes de iniciar. O padrão é 250 ms após cada resposta, entre 100 e 2000 ms. Uma aba com música ativa pode gerar até cerca de 16 requisições por segundo no padrão. Verifique a carga no Holyrics. Feche abas extras. O endereço local expõe a prévia e os textos a outros processos locais enquanto o servidor estiver aberto. Não encaminhe a porta.

## Projeção experimental no Windows

### Configurações e perfis

Abra `npm run painel -- --editor` ou clique com o botão direito no ícone verde da bandeja e escolha **Configurações e perfis…**. A janela do operador mostra exemplos na proporção da tela selecionada. Use as setas para ensaiar sem interferir no Holyrics.

O visual anterior aparece como **Meu painel** junto dos cinco modelos iniciais. Duplique um perfil antes de experimentar. Para renomear, altere o nome em **Visual**. Criação, edição, seleção e exclusão ficam em rascunho até clicar em **Salvar perfis e aplicar**. O botão salva todos os perfis e coloca o selecionado na saída. Cada nome deve ser único. A opção de restaurar o padrão volta ao estilo base do aplicativo.

Em **Visual**, ajuste fonte instalada, tamanho relativo, peso, cor, altura da linha e alinhamento. O ajuste automático ainda reduz blocos muito longos para caberem no painel.

Escolha o gradiente original, cor sólida, gradiente de duas cores, imagem local (JPG, PNG ou WebP) ou vídeo local em loop sem áudio (MP4 ou WebM com codec compatível). Use **Escurecer** para melhorar o contraste sobre mídia. Mantenha o arquivo no caminho escolhido. O aplicativo salva uma referência local.

Em **Movimento**, escolha Coluna, Espaço 3D, Túnel 3D ou Sem animação. A duração menor acelera o movimento. O espaçamento entre blocos se aplica à coluna. O número de slides anteriores e seguintes é um limite máximo, sujeito ao espaço disponível e à perspectiva. Ajuste desfoque e opacidade separadamente.

Os perfis ficam em `%APPDATA%\Holyrics Motion\visual.json`. A prévia da janela administrativa usa o motor da saída. A página do navegador é uma ferramenta separada da Fase 1.

### Conexão direta opcional

Os botões **Projeção** e **Conexão** ficam na barra superior. Feche o painel aberto com Esc, com o botão × ou clicando fora dele. A aba e as mudanças do perfil são preservadas.

O servidor existente continua sendo usado por padrão. No menu **Conexão**, deixe o token em branco para conferir o servidor atual. Para usar a API diretamente pelo aplicativo, informe a porta local e o token dedicado. Clique em **Testar** e depois em **Salvar conexão direta**. A conexão muda imediatamente. A partir daí, o painel dispensa o servidor da porta 4173. A página do navegador ainda requer esse servidor.

O Motion mantém o token protegido em `connection.json` via safeStorage do Electron no Windows. O segredo depende do usuário do Windows e pode ser acessível a outros programas executados pela mesma conta. Para remover a credencial, use **Esquecer token e usar servidor local**. Revogue também o token no Holyrics se ele tiver sido exposto.

**Importar na prévia** traz o tema do slide atual para edição. Para seguir os temas automaticamente, marque **Acompanhar o tema de cada slide** e salve a conexão direta. Ambas as opções requerem GetThemes. O estilo local prevalece nos campos não suportados. O acompanhamento pode mudar a fonte e substituir um vídeo por uma cor sólida se esse for o fundo definido no tema. Para preservar o perfil integralmente, mantenha essa opção desligada.

### Projeção

No menu **Projeção**, escolher uma tela ou ativar e ocultar a saída tem efeito imediato. O teste de cinco segundos só é permitido com a projeção desligada. Ele usa uma frase de teste com o estilo aplicado e volta ao estado desligado. Evite executá-lo durante o culto.

O comando padrão inicia desativado. Para retomar explicitamente no monitor secundário salvo, use `npm run painel -- --activate`. Se houver uma música válida, a janela poderá aparecer imediatamente. A opção não altera a preferência nas próximas inicializações.

Use o modo **Estender** do Windows.

1. Em horário de ensaio, execute `npm run painel` se o aplicativo ainda estiver fechado. Caso use o servidor local em vez da conexão direta, deixe o servidor real em outro terminal e feche a prévia do navegador para evitar consultas duplicadas.
2. Na bandeja do Windows, procure o ícone verde de três barras, inclusive nos ícones ocultos. Clique com o botão direito e selecione a tela de apresentação pela resolução. A principal fica bloqueada. A escolha é salva no perfil local do Windows. Confirme a orientação antes de ativar.
3. Marque **Ativar projeção**. A saída pode aparecer imediatamente se houver música. Avance apenas pelo Holyrics. A seleção de efeitos do navegador não altera a janela dedicada.
4. Teste avanço, retorno, F10, encerramento, mudança para versículo, vídeo e alerta. Confira foco, cursor e atalhos. A sobreposição é opaca. Se o Holyrics continuar informando música durante outra mídia, ela poderá encobrir essa mídia. Não use em culto até concluir o ensaio.
5. Use **Ocultar agora** para desativar ou **Encerrar** para sair. A projeção inicia desativada em cada execução. Ao reconectar uma tela com o mesmo identificador, a saída habilitada pode voltar automaticamente após nova leitura. Se o ID mudar, selecione a tela novamente.
