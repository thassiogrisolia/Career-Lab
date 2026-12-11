# Compartilhamento temporário — V1.9.0

A página reutiliza o renderizador do Perfil completo e o componente SkillsMap/SkillSphere. A prévia é uma projeção explícita de dados de apresentação, não o cofre. Arquivos originais, hashes, caminhos de documentos, tokens, anotações dos registros e contato não são incluídos; recomendações de terceiros ficam de fora. Texto livre e URLs precisam de revisão humana. O acesso é por posse de link aleatório de 256 bits; não comprova a identidade do destinatário. Não encaminhe para terceiros.

## Configuração isolada (referência)
1. Criar projeto Firebase separado no plano Spark, habilitar Cloud Firestore em modo produção e Firebase Authentication por e-mail/senha. Criar um usuário proprietário com senha independente do cofre; obter seu UID.
2. Substituir o UID placeholder em firestore.rules pelo UID real; publicar SOMENTE essas regras nesse projeto separado. Nunca usar regras de teste ou repositório público para dados.
3. Inserir o ID do projeto e a chave pública da aplicação web em src/domain/shareConfig.ts. Não inserir token, senha ou chave de conta de serviço. Configurar restrições apropriadas à chave e domínio GitHub Pages autorizado, verificar REST do navegador.
4. Validar em projeto de homologação com dados fictícios: proprietário cria/lista/exclui, destinatário sem conta lê somente por token válido, desconhecido não lista nem grava, link vencido é rejeitado pelo servidor, revogado deixa de funcionar; validar erro de rede, expiração com página aberta e esfera no celular. Recomendado antes de distribuir links reais.
5. Sem configuração, o botão mostra prévia e não gera links. Nenhum dado real é enviado sem confirmação explícita da prévia.

## Limites
- Padrão 30 minutos; personalizado de 1 minuto a 365 dias. Data de expiração validada contra request.time pelas regras. A página consulta novamente a cada 10 segundos; novo acesso é negado imediatamente pelo serviço após revogação/expiração. Não é possível revogar cópias já obtidas.
- Snapshot estático do conteúdo aprovado, independente do cofre; alterações posteriores exigem novo link.
- Firestore guarda apenas a projeção aprovada, não o conteúdo integral privado; o provedor recebe esses dados. Links expirados ficam armazenados, mas inacessíveis ao público, até exclusão pelo proprietário. Não foi ativada política TTL nem faturamento.
- Nenhuma senha ou token é salvo pelo módulo no navegador; sessão do proprietário em memória. Regras de servidor, não uma tela de login, impedem listagem e escrita anônimas. Não adicionar credenciais ao código. O aplicativo público e o cofre privado continuam separados.

## Homologação ao vivo
Com SHARE_RELEASE_APPROVED=false, o envio do currículo real é bloqueado. O botão Testar segurança utiliza apenas registros fictícios e verifica permissões HTTP reais do Firestore, expiração pelo servidor e revogação. Ao finalizar, tenta excluir os registros fictícios; se a rede falhar, o proprietário pode excluí-los em Links gerenciados. Nesta versão SHARE_RELEASE_APPROVED=true por autorização expressa do proprietário, que solicitou publicação direta após configurar as regras. O teste ao vivo ainda não foi executado; continua disponível no painel, sem necessidade de ambiente separado.


## V1.10.0 — currículo bilíngue e histórico

- O perfil completo apresenta a esfera interativa após o resumo, com navegação por seções e seletor PT-BR/EN. O PDF usa a impressão do navegador no idioma ativo; a esfera interativa não faz parte do arquivo estático. PDFs baixados não são revogáveis.
- O proprietário pode revisar textos em Perfil > Traduções do currículo (EN). Os rótulos do sistema têm tradução local. Textos livres sem tradução permanecem no original, sem envio a serviços externos. Só traduções de campos da projeção autorizada entram no snapshot. Links anteriores permanecem válidos, mas não ganham traduções privadas adicionadas depois; gere um novo link após salvar e revisar.
- Para ativar o histórico, publique o arquivo `firestore.rules` atualizado no console do projeto, substituindo REPLACE_WITH_OWNER_UID pelo UID proprietário já utilizado nas regras em produção. Não publique o placeholder. As regras anteriores continuam funcionando para os links, mas recusam a coleta e a consulta de histórico. O histórico não altera a validade ou revogação.
- O agregado guarda contagem e horários de primeira/última abertura gerados no servidor. É uma métrica de aberturas enviadas pelo navegador, não uma identificação nem uma trilha de auditoria incontestável: quem possui um link válido pode repetir incrementos; clientes que bloqueiam a coleta não contam. Não há retroatividade, IP ou identificadores pessoais na estrutura. A coleta usa a cota gratuita existente; monitore uso. Revogar bloqueia imediatamente novos incrementos e tenta excluir o agregado; se a limpeza falhar, o administrador pode removê-lo pelo console.

### V1.10.1 — painel privado
Após autenticar, abra Histórico de acessos em Compartilhar perfil. O resumo agrega somente respostas efetivamente consultadas dos links atuais, com filtro por validade e primeiro/último acesso em Brasília. Não confundir indisponibilidade com zero. Revogados e aberturas anteriores à ativação das regras não aparecem. Não adiciona geolocalização, identificação ou coleta de comportamento.
### V1.10.2
Bandeiras SVG locais, vocabulário técnico ampliado e importação/exportação em lote de traduções do perfil compartilhável em Perfil > Traduções do currículo (EN). A tradução dos textos livres requer revisão e preenchimento; não há envio automático a serviços externos. O JSON é local e não deve ser publicado no repositório. Após importar, salve/sincronize o cofre e gere novo link para incluir as traduções revisadas. Corrigido o template de regras para refletir o histórico básico já publicado manualmente; não é necessário republicar se as regras em produção já estiverem corretas.

### V1.10.3
Seletor visual PT/EN com bandeiras, preservando pt-BR/en-US internamente. Glossário adicional de cargos, áreas, cursos e competências. A revisão contabiliza compostos parcialmente traduzidos como pendentes; nomes oficiais podem ser confirmados manualmente. O arquivo de tradução em lote contém apenas textos projetados para compartilhamento. Descrições pessoais não são colocadas no repositório público; importar a tradução revisada no cofre e gerar novo link.
