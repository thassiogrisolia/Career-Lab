# Agente Windows
Requer Python 3.11+ e dependências: `py -m pip install -r agent/requirements.txt`.
 
1. Abra Career Lab e salve o cofre inicial (importe a planilha/backup antes).
2. Execute `py agent/sync.py --root "C:\caminho\~TREINAMENTOS"`.
3. Informe o token fine-grained somente para Career-Lab-Data (privado) e a mesma senha de cofre. Não são gravados em disco.
4. O agente mostra o total de arquivos elegíveis e solicita confirmação. Envia apenas arquivos novos por SHA-256; associa os comprovantes existentes. Cursos desconhecidos entram em revisão. Não move ou apaga originais.
5. Para receber solicitações do botão Configurações > Solicitar sincronismo, execute com `--watch`. Mantenha o PC ligado e o processo aberto. A cada 60 segundos, consulta o marcador de solicitação no GitHub. O botão Sincronizar no celular atualiza o cadastro remoto após o agente concluir.
 
A pasta raiz aceita documentos soltos para migração; apenas subpastas anuais diretas YYYY são lidas. Não percorre outras pastas. A pasta de origem pode estar em qualquer disco local, mesmo se anteriormente sincronizada por OneDrive; o agente não usa nenhuma API OneDrive. O agente não faz OCR nem autentica emissores. Antes de enviar, confirme autorização dos documentos corporativos. Em conflito de edição, não sobrescreve o manifesto; repita a sincronização após atualizar. A senha permanece na memória enquanto o processo estiver em execução.

## V0.2.2: organização e recebimento
O agente não é necessário para acessar o site ou enviar certificados pelo celular. É necessário para atualizar a pasta física do Windows remotamente.
- Ensaio: `py agent/sync.py --root "C:\caminho\~TREINAMENTOS" --organize`. Lê o manifesto por hash, propõe pastas anuais; não grava nem move nada.
- Definitivo: mesmo comando com `--apply`. Revise o plano e digite ORGANIZAR. Nunca sobrescreve destinos. Arquivos com data incerta ou conflito ficam para revisão. O relatório JSONL é gravado na raiz. Usa hard link exclusivo e verifica SHA-256 antes de remover o nome antigo; se o sistema de arquivos não suportar, mantém o original.
- Sincronização bidirecional: `py agent/sync.py --root "C:\caminho\~TREINAMENTOS" --watch --download`. Enquanto o agente estiver aberto, recebe os documentos novos do cofre e os coloca na pasta anual, inclusive envios do celular. Nomes conflitantes ganham sufixo de hash. Arquivos idênticos não são duplicados; anos desconhecidos ficam para revisão. Nunca percorre subpastas não anuais.
- Não combine a organização com sincronismo: execute o ensaio e a organização separadamente.

## Portfólio acadêmico V2.0
Extraia o ZIP acadêmico fornecido ao proprietário em `~TREINAMENTOS/Graduacao_UNEMAT` ou importe o ZIP na interface. Para o agente, o arquivo `academic-portfolio.json` fica diretamente nessa pasta. Atualize o código do agente e use o botão de sincronismo acadêmico. Os PDFs são identificados pelo SHA-256, mesmo com nomes diferentes, e arquivados sem mover originais. A importação não cria cursos ou horas.

## V2.0.6 — Importação documental
Para um ZIP auditado compatível, use `py agent/import_archive.py --zip CAMINHO_ZIP --root CAMINHO_TREINAMENTOS`. Os lançadores específicos dos pacotes privados podem baixar o agente automaticamente a partir de um commit fixado. O importador oficial mostra o plano e exige IMPORTAR. A verificação de originais remotos tenta até seis leituras quando a API retorna ausência; erros de integridade ou autenticação interrompem imediatamente. Não substitui arquivos divergentes nem dispensa a conferência do manifesto. A atualização do shell web não executa a importação local.

## V2.3.0 — Controles independentes
Atualize o agente para aceitar organização explicitamente autorizada de um curso concluído mesmo com RH pendente. O código mantém a conferência do manifesto, hash, destino e original remoto e não muda RH. Versões antigas ainda podem recusar a operação; a alternativa é Enviar comprovante diretamente no site, sem registrar entrega ao RH.
