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
