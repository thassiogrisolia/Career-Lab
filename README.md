# Career Lab
Plataforma privada de desenvolvimento profissional e acadêmico. Versão inicial 0.1.0.

## Arquitetura
- React + TypeScript + Vite (interface responsiva).
- `src/domain`: regras puras de cursos, vencimentos e importação.
- `src/infra`: GitHub Contents API, cofre AES-GCM, Excel e documentos.
- `src/features`: painel, cursos, visualizador, radar, agenda, perfil e currículo.
- `agent/`: sincronização Windows, independente da interface.
- `vault/`: somente envelopes criptografados, nunca PDFs originais nem tokens em claro.
- Nenhuma integração OneDrive, Lattes ou LinkedIn.
 
## Instalação e acesso
Node.js 22+. Execute `npm install`, `npm test`, `npm run build` e `npm run dev`. Para hospedar o shell, habilite GitHub Pages em Settings > Pages > GitHub Actions. A disponibilidade de Pages para repositórios privados depende do plano. **O site Pages pode ser público mesmo quando o repositório é privado.** Apenas o shell genérico deve ser publicado, nunca a pasta vault ou documentos.
 
Crie um token fine-grained no GitHub, limitado ao Career-Lab, com Contents read/write. Insira o token e uma senha de cofre forte na interface HTTPS. Não guarde token no código nem compartilhe senha. O aplicativo confirma a visibilidade privada antes de gravar. Token e chave ficam em memória; ao sair, a sessão é descartada. A senha não pode ser recuperada. Guarde-a separadamente. O GitHub não é um backup exclusivo: mantenha os originais localmente. O histórico Git mantém versões criptografadas; alteração de senha exige migração de todo o cofre.
 
## Migração
1. Desbloqueie o cofre.
2. Importe a planilha de auditoria (abas Cursos e Auditoria) ou restaure o cadastro inicial JSON. **Salve o cofre antes de enviar arquivos.**
3. Selecione a pasta ~TREINAMENTOS no computador. Apenas PDFs/imagens soltos na raiz e arquivos diretamente dentro de subpastas YYYY são considerados. Outras subpastas são ignoradas.
4. Revise os novos documentos. O SHA-256 associa os arquivos aos registros de auditoria já importados. Novos cursos ficam pendentes até revisão.
5. No celular, desbloqueie o mesmo cofre e use Atualizar dados. Em Configurações, solicite sincronismo ao agente Windows; o sistema aguarda o retorno e atualiza o cadastro.
 
O agente Windows permite sincronizar a pasta diretamente ao GitHub sem OneDrive. Veja agent/README.md. O celular não lê a pasta do Windows diretamente. Nenhum original é movido ou excluído.
 
## Segurança e limites
A criptografia é local (AES-256-GCM, PBKDF2-SHA256 600.000 iterações, salt aleatório). O GitHub recebe apenas conteúdo cifrado. A chave fica na memória durante a sessão. Não hospede o shell em domínio não confiável. Evite publicar documentos de terceiros e confirme autorização corporativa. Links de autenticação são evidências, não prova automática; a aplicação não declara autenticidade sem confirmação. Importação por nome/texto é sugestiva e exige revisão humana. Não há reconhecimento automático de assinaturas nesta versão. Radar inicial é catálogo de oportunidades, não monitoramento online contínuo; disponibilidade deve ser confirmada.
 
## Estado
Base inicial implementada; o build, deploy e testes no Windows/celular devem ser verificados antes de uso definitivo. Não há dados pessoais no código-fonte.
