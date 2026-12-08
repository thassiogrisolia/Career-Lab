# Career Lab
Plataforma privada de desenvolvimento profissional e acadêmico. Versão 0.2.0. Código público e dados privados separados.

## Arquitetura
- React + TypeScript + Vite (interface responsiva).
- `src/domain`: regras puras de cursos, vencimentos e importação.
- `src/infra`: GitHub Contents API, cofre AES-GCM, Excel e documentos.
- `src/features`: painel, cursos, visualizador, radar, agenda, perfil e currículo.
- `agent/`: sincronização Windows, independente da interface.
- `thassiogrisolia/Career-Lab`: código e interface; pode ser público para hospedagem gratuita.
- `thassiogrisolia/Career-Lab-Data`: repositório obrigatoriamente privado, onde `vault/` contém envelopes criptografados e marcadores técnicos de sincronismo; nunca PDFs originais nem tokens em claro.
- Nenhuma integração OneDrive, Lattes ou LinkedIn.
 
## Instalação e acesso
Node.js 22+. Execute `npm install`, `npm test`, `npm run build` e `npm run dev`. Para hospedar gratuitamente, use o repositório de código público Career-Lab e habilite Settings > Pages > GitHub Actions. O repositório Career-Lab-Data deve permanecer privado. Apenas o shell genérico é publicado, nunca o cofre ou documentos. Não troque a visibilidade de Career-Lab-Data.
 
Crie um token fine-grained no GitHub, limitado exclusivamente ao Career-Lab-Data, com Contents read/write. Insira o token e uma senha de cofre forte na interface HTTPS. Não guarde token no código nem compartilhe senha. O aplicativo verifica o nome exato e a visibilidade privada de Career-Lab-Data antes de desbloquear e gravar. Não conceda ao token acesso ao repositório de código ou a outros projetos. Token e chave ficam em memória; ao sair, a sessão é descartada. A senha não pode ser recuperada. Guarde-a separadamente. O GitHub não é um backup exclusivo: mantenha os originais localmente. O histórico Git mantém versões criptografadas; alteração de senha exige migração de todo o cofre.
 
## Migração
1. Desbloqueie o cofre.
2. Importe a planilha de auditoria (abas Cursos e Auditoria) ou restaure o cadastro inicial JSON. **Salve o cofre antes de enviar arquivos.**
3. Selecione a pasta ~TREINAMENTOS no computador. Apenas PDFs/imagens soltos na raiz e arquivos diretamente dentro de subpastas YYYY são considerados. Outras subpastas são ignoradas.
4. Revise os novos documentos. O SHA-256 associa os arquivos aos registros de auditoria já importados. Novos cursos ficam pendentes até revisão.
5. No celular, desbloqueie o mesmo cofre e use Atualizar dados. Em Configurações, solicite sincronismo ao agente Windows; o sistema aguarda o retorno e atualiza o cadastro.
 
O agente Windows permite sincronizar a pasta diretamente ao GitHub sem OneDrive. Veja agent/README.md. O celular não lê a pasta do Windows diretamente. Nenhum original é movido ou excluído.
 
## Segurança e limites
A criptografia é local (AES-256-GCM, PBKDF2-SHA256 600.000 iterações, salt aleatório). O GitHub recebe apenas conteúdo cifrado. A chave fica na memória durante a sessão. Não hospede o shell em domínio não confiável. Evite publicar documentos de terceiros e confirme autorização corporativa. Links de autenticação são evidências, não prova automática; a aplicação não declara autenticidade sem confirmação. Importação por nome/texto é sugestiva e exige revisão humana. Não há reconhecimento automático de assinaturas nesta versão. Radar inicial é catálogo de oportunidades, não monitoramento online contínuo; disponibilidade deve ser confirmada.
 
## Implantação inicial
1. Crie Career-Lab-Data privado, com README inicial. Nunca habilite Pages nesse repositório.
2. Audite o histórico do repositório de código antes de torná-lo público.
3. Habilite Pages no Career-Lab com fonte GitHub Actions e execute o workflow de publicação.
4. Crie o token exclusivo de dados e configure o cofre na interface HTTPS.
5. Importe o pacote privado de migração localmente; não o envie ao repositório de código.

## Estado
A publicação e a integração real com dados privados precisam ser homologadas. Não há certificados nem dados cadastrais no código-fonte.
