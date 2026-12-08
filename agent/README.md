# Agente Windows
Requer Python 3.11+ e dependências: `py -m pip install -r agent/requirements.txt`.
 
1. Abra Career Lab e salve o cofre inicial (importe a planilha/backup antes).
2. Execute `py agent/sync.py --root "C:\caminho\~TREINAMENTOS"`.
3. Informe o token fine-grained somente para Career-Lab-Data (privado) e a mesma senha de cofre. Não são gravados em disco.
4. O agente mostra o total de arquivos elegíveis e solicita confirmação. Envia apenas arquivos novos por SHA-256; associa os comprovantes existentes. Cursos desconhecidos entram em revisão. Não move ou apaga originais.
5. Para receber solicitações do botão Configurações > Solicitar sincronismo, execute com `--watch`. Mantenha o PC ligado e o processo aberto. A cada 60 segundos, consulta o marcador de solicitação no GitHub. O botão Sincronizar no celular atualiza o cadastro remoto após o agente concluir.
 
A pasta raiz aceita documentos soltos para migração; apenas subpastas anuais diretas YYYY são lidas. Não percorre outras pastas. A pasta de origem pode estar em qualquer disco local, mesmo se anteriormente sincronizada por OneDrive; o agente não usa nenhuma API OneDrive. O agente não faz OCR nem autentica emissores. Antes de enviar, confirme autorização dos documentos corporativos. Em conflito de edição, não sobrescreve o manifesto; repita a sincronização após atualizar. A senha permanece na memória enquanto o processo estiver em execução.
