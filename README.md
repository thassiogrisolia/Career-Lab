# Career Lab
**Desenvolvido por Thassio Grisólia.**
Plataforma privada de desenvolvimento profissional e acadêmico. Versão 2.3.2. Código público e dados privados separados.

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
 
Crie um token fine-grained no GitHub, limitado exclusivamente ao Career-Lab-Data, com Contents read/write. Insira o token e uma senha de cofre forte na interface HTTPS. Não guarde token no código nem compartilhe senha. O aplicativo verifica o nome exato e a visibilidade privada de Career-Lab-Data antes de desbloquear e gravar. Não conceda ao token acesso ao repositório de código ou a outros projetos. A chave e o token desbloqueado ficam em memória. Se escolher Lembrar este dispositivo, apenas um envelope AES-GCM do token fica no navegador, com salt separado e senha de acesso como chave; a senha não é armazenada. Trocar token remove esse envelope. A senha não pode ser recuperada. Guarde-a separadamente. O GitHub não é um backup exclusivo: mantenha os originais localmente. O histórico Git mantém versões criptografadas; alteração de senha exige migração de todo o cofre.
 
## Migração
1. Desbloqueie o cofre.
2. Importe a planilha de auditoria (abas Cursos e Auditoria) ou restaure o cadastro inicial JSON. **Salve o cofre antes de enviar arquivos.**
3. Selecione a pasta ~TREINAMENTOS no computador. Apenas PDFs/imagens soltos na raiz e arquivos diretamente dentro de subpastas YYYY são considerados. Outras subpastas são ignoradas.
4. Revise os novos documentos. O SHA-256 associa os arquivos aos registros de auditoria já importados. Novos cursos ficam pendentes até revisão.
5. No celular, desbloqueie o mesmo cofre e use Atualizar dados. Em Configurações, solicite sincronismo ao agente Windows; o sistema aguarda o retorno e atualiza o cadastro.
 
O agente Windows permite sincronizar a pasta diretamente ao GitHub sem OneDrive. Veja agent/README.md. O celular não lê a pasta do Windows diretamente. A sincronização não move nem exclui originais. A organização local é uma operação separada, com ensaio e confirmação explícita.
 
## Segurança e limites
A criptografia é local (AES-256-GCM, PBKDF2-SHA256 600.000 iterações, salt aleatório). O GitHub recebe apenas conteúdo cifrado. A chave fica na memória durante a sessão. Não hospede o shell em domínio não confiável. Evite publicar documentos de terceiros e confirme autorização corporativa. Links de autenticação são evidências, não prova automática; a aplicação não declara autenticidade sem confirmação. Importação por nome/texto é sugestiva e exige revisão humana. Na aba Certificados, Enviar certificado analisa PDF e QR, solicita confirmação da data e dos campos, detecta duplicidade por hash e permite vincular a um curso existente. Fotos sem texto extraível exigem conferência manual. O agente --watch --download recebe os originais na pasta local anual. Não há reconhecimento automático de assinaturas nesta versão. Radar inicial é catálogo de oportunidades, não monitoramento online contínuo; disponibilidade deve ser confirmada.
 
## Implantação inicial
1. Crie Career-Lab-Data privado, com README inicial. Nunca habilite Pages nesse repositório.
2. Audite o histórico do repositório de código antes de torná-lo público.
3. Habilite Pages no Career-Lab com fonte GitHub Actions e execute o workflow de publicação.
4. Crie o token exclusivo de dados e configure o cofre na interface HTTPS.
5. Importe o pacote privado de migração localmente; não o envie ao repositório de código.

## Estado
A publicação e a integração real com dados privados precisam ser homologadas. Não há certificados nem dados cadastrais no código-fonte.

## Comprovantes escolares
Em Acadêmico → Formação acadêmica → Comprovantes escolares, selecione a etapa e envie o PDF frente e verso. O original é criptografado no caminho privado `vault/school-documents/<sha256>.bin`, separado dos cursos e do agente Windows. Não há contagem de horas nem pendência RH. Guarde os originais em uma pasta escolar separada; o envio pela interface não move arquivos locais.

O agente 1.4.4 oferece sincronismo acadêmico explícito no menu Acadêmico. PDFs escolares são importados sem RH ou horas. Cópias frente e verso de eventos já arquivados são associadas somente quando título e ano correspondem de forma única; versões com bytes diferentes ficam em `ano/Cópias locais`, sem novos registros. Arquivos ambíguos e conflitos permanecem intactos.

## Trajetória privada
Perfil → Trajetória e histórico permite importar JSON schema 1 com employment, languages, training e skills, sem dados pessoais no shell público. Experiências têm datas parciais e fonte; idiomas distinguem autodeclaração e comprovação. Capacitações históricas ficam fora dos totais até o cadastro normal do curso; o vínculo exige original arquivado e não cria cursos. Salve pelo cabeçalho para cifrar no cofre.

V1.5.1: progressão de cargos por vínculo, cargo oficial opcional e preferências de temas excluídos das sugestões. Importação privada com reconcile=true permite consolidar correspondências explícitas por company/role/start em replaces; demais registros são preservados. Confira e salve no cofre.

V1.6.0: perfil completo preservado; currículo executivo em coluna única, compacto, sem foto, com foco geral ou por área. Seleção local por palavras-chave dos registros existentes, preservando promoções e vínculos atuais; até cinco experiências detalhadas e oito capacitações. Word e impressão usam o mesmo modelo executivo. Não há garantia de compatibilidade com todos os ATS nem de número fixo de páginas.

V1.6.1: promoção em linha compacta com seta; idiomas exibem nível e instituição opcional. Metadados de evidência e origem continuam privados, disponíveis apenas na edição. Os formatos completo e executivo e as exportações compartilham o mesmo formatador de idiomas.

V1.6.2: atualização complementar de experiências por identidade exata, preservando períodos e progressões; áreas profissionais e conferência de capacitações históricas. Correspondências automáticas exigem título, instituição e ano coincidentes e documento arquivado; nomes alternativos são apenas sugestões. Dados pessoais permanecem no cofre.

V1.6.3: prioridade, prazo de acesso, progresso manual e link de continuidade no Radar. Agenda destaca urgências (até três dias restantes ou prioridade manual urgente); prazos vencidos permanecem no Radar, fora das sugestões. Datas e status pessoais são salvos somente no cofre. Catálogo inclui CLP Básico Mitsubishi, página específica e 12h oficiais.

V1.6.4: busca no Radar, título vermelho e prazo explícito para urgências; CLP Básico em prioridade editorial alta. Atalhos #study? permitem aplicar dados de matrícula de um curso existente somente após confirmação no navegador; salve no cofre. Biblioteca escolar aceita históricos e certificados na mesma etapa.

V1.7.0: importação histórica assistida por pacote auditado (agent/import_archive.py), datas parciais, horas-aula separadas de horas de relógio, biblioteca de reconhecimentos e vivências. O importador é executado localmente com token já salvo, mostra plano antes de escrever, usa SHA-256 e mantém versões substituídas recuperáveis. Não publica documentos no repositório público.

V1.8.0: mapa de competências por áreas, gráficos com todos os rótulos, grupo de normas regulamentadoras e prévia de adequações em Configurações. Aplicação no cofre somente após confirmação e Salvar. Para renomear NRs locais após gravar o cadastro, execute `py agent/rename_nr.py --root CAMINHO` e confirme o plano; arquivos são comparados por hash.

V1.8.1: esfera SVG com projeção 3D, arraste, rotação opcional, seleção por teclado, filtros e relações temáticas explicadas; preserva o mapa de competências e utiliza somente os dados do perfil desbloqueado localmente.

V1.8.2: painel de reconhecimentos e vivências com abertura direta dos PDFs; regularização privada com leitura local dos PDFs e gravação em uma única ação. Arquivos digitalizados sem texto são tratados por metadados auditados, e classificações incertas permanecem para conferência.

V1.8.3: honrarias e moções e esportes e vivências como dois indicadores amarelos de Gestão documental e vencimentos, com navegação direta para cada categoria do acervo privado. Removida a listagem duplicada do painel.

V1.8.4: visualizador responsivo de todos os comprovantes, ajuste à tela e à largura, leitura da orientação do texto por página, rotação manual e persistência opcional no manifesto cifrado. PDFs sem texto utilizam a rotação declarada e podem ser corrigidos manualmente; originais, assinaturas e hashes não são alterados.

V1.8.5: identificação de autoria no rodapé da tela de acesso e de todas as telas do aplicativo, em Configurações → Sobre o Career Lab, na documentação e nos metadados. Exportações curriculares e certificados originais não recebem marca de autoria.

V1.8.6: treinamentos técnicos concluídos sem certificação emitida, com modalidade, período, contratante, instrutor e competências abordadas; currículo e mapa de competências utilizam os registros autodeclarados sem somar horas, documentos ou pendências de RH.

V1.8.7: treinamentos sem certificação emitida também aparecem em Cursos e qualificações, com filtros por ano, categoria, situação e pesquisa; ficha informativa, sem alterar os totais ou duplicar registros do histórico.

## Compartilhamento temporário (V1.9.0)
Veja [configuração e validação do compartilhamento](docs/profile-share.md). Projeto separado configurado; publicação das regras confirmada pelo proprietário. A verificação ao vivo permanece disponível no painel.

## V2.0 — Portfólio acadêmico e científico
Importe em Acadêmico o ZIP privado com `academic-portfolio.json` e PDFs conferidos por SHA-256. A graduação não entra nas horas de cursos. O currículo e a esfera mostram evidências acadêmicas e de pesquisa; o checklist e os documentos ficam no cofre. O link temporário continua limitado à projeção revisada do perfil. O envio de documentos ao recrutador exige implantação e homologação das regras adicionais de compartilhamento.

### Compartilhamento de anexos
As regras `firestore.rules` incluem anexos subordinados ao link temporário. Preserve o UID real do proprietário na implantação: o arquivo do repositório usa um marcador, não deve ser publicado sem substituição. Execute a homologação com dados fictícios em Currículo → Compartilhar perfil → Testar segurança. Até confirmar, não envie anexos reais. A ata é pré-selecionada; outros documentos são opcionais, histórico oficial nunca é candidato. A revogação/expiração bloqueia consultas novas inclusive se a limpeza dos fragmentos falhar; cópias já baixadas não podem ser revogadas. Excluir os links expirados remove os fragmentos; não existe TTL automático para subcoleções.

A homologação de anexos é separada da homologação de links de texto. A geração com documentos só é habilitada após o teste fictício na sessão corrente. Não substitua as regras ativas por um UID fictício.

V2.0.1: destaque acadêmico compacto, com a mesma classe visual das promoções profissionais; sem alteração de dados ou permissões.

V2.0.2: botão compacto para apresentação interativa; link direto ao código-fonte removido do cartão e de novas projeções compartilhadas, sem alterar o repositório do projeto nem os dados privados.

V2.0.3 — Relevância das capacitações: ordem fixa de categorias prioriza formação acadêmica/científica, gestão/liderança e TIC/dados. Dentro das áreas, usa aderência (40), aplicação (25), evidência (15), atualidade/validade (10) e carga (10). A pontuação detalhada é exclusiva da consulta privada, não é enviada aos recrutadores. Novos snapshots e Word completo recebem a ordem calculada; snapshots anteriores preservam a ordem interna dos cursos, com categorias reordenadas na visualização. Todos os registros e totais são preservados.

V2.0.4 — Integridade de carga horária: zero contábil legado é exibido como CH não informada quando não há duração positiva declarada. Horas-aula documentadas não são convertidas automaticamente. Painel, gráficos, filtro de cursos, auditoria, currículo PT/EN, impressão e exportações distinguem dados ausentes; a ficha registra fonte e histórico privado das correções de CH. Nenhuma migração estima durações, modifica certificados ou altera os totais existentes. As correções manuais exigem salvar o cofre.

V2.0.5 — Compras públicas: classificação de licitações e pregões em Processos corporativos na importação histórica; competências no grupo Gestão administrativa e negócios, com relações temáticas de contratação, conformidade, planejamento e fornecedores. Rótulos e relações disponíveis em PT/EN. O código não contém documentos ou dados pessoais, não reimporta registros e não altera o cofre; as relações dependem das competências existentes no perfil.

V2.0.6 — Automação industrial e gestão documental: agrupamento de CLP, IHM, GX Works3, Ladder e ST; relações temáticas de controle, instrumentação, comunicação e visualização operacional, com traduções PT/EN. O agente classifica capacitações CLP/IHM e tenta até seis leituras de originais temporariamente indisponíveis, sem dispensar SHA-256 ou autenticação criptográfica. Importação histórica em lote mantém prévia, confirmação, backup e organização anual. O download automático do agente é realizado pelos lançadores dos pacotes privados; não é uma nova função do navegador. Sem migração de dados ou reimportação automática.

V2.0.7 — Acesso automático: dispositivos previamente associados no modo somente token tentam entrar uma vez por abertura, recuperando o token cifrado local e revalidando o repositório privado e o manifesto no GitHub. Falhas mantêm a tela de entrada manual; cofres antigos com senha não entram automaticamente. Sair pausa a entrada automática na aba atual, inclusive ao recarregar, até a próxima entrada manual; Trocar token / esquecer dispositivo remove a associação local. Não há nova permissão, migração ou alteração dos dados privados. A confiança é específica ao perfil do navegador; use apenas em dispositivos com acesso protegido.

V2.0.8 — Conferência por acesso: após autenticação, consulta o inventário privado e verifica os originais referenciados (inclusive arquivados, escolares e reconhecimentos) por descriptografia e SHA-256. Objetos não referenciados são apenas sinalizados. Solicita detecção e recebimento ao agente Windows, sem substituir solicitações de organização pendentes. O agente atualizado verifica cópias locais e recupera somente blobs remotos ausentes cujo original local corresponda exatamente ao hash do manifesto. Não sobrescreve arquivos divergentes, não move nem exclui automaticamente, não inventa entrega ao RH. Cursos individuais novos entram pendentes; para regularização de registros concluídos a partir de 17/12/2026 sem estado de RH, a aplicação exige comprovante remoto íntegro e preserva estados explícitos e registros históricos anteriores. Alterações aguardam ausência de edições locais, com proteção contra concorrência. Ressalvas aparecem somente quando necessárias; histórico técnico local guarda apenas contagens. O agente Windows precisa estar ativo e atualizado para a verificação local completa; sem ele, apenas a etapa remota é realizada. O importador aceita minutos inteiros. A auditoria não certifica autenticidade do emissor.

A conferência verifica também o SHA-256 de objetos válidos sem referência, sem adotá-los automaticamente. PDFs ativos com texto extraível são lidos nas duas primeiras páginas; cargas e datas explicitamente reconhecidas e divergentes são sinalizadas, nunca substituídas sem confirmação documental. A leitura não é OCR nem comprovação de autenticidade. A atualização do manifesto usa uma instância separada do cofre e não substitui alterações locais concorrentes.

V2.0.9 — Regularização de RH prioritária: cursos individuais concluídos desde 17/12/2026 sem situação de entrega recebem Pendente no desbloqueio, antes da auditoria integral. Não depende da existência do PDF, pois entrega e integridade são controles separados. Não altera entregas explícitas, cursos anteriores, datas ou horas. Gravação sujeita à revisão concorrente do manifesto; falhas são sinalizadas e a auditoria tenta novamente. Não exige atualização do agente Windows.

V2.1.0 — Arquivamento independente do RH: o envio explícito pelo site mantém a situação de entrega e confere novamente os bytes remotos. O agente atualizado arquiva hashes já detectados, vinculados a um curso individual e presentes na pasta anual correspondente, sem mover, concluir ou confirmar RH. Arquivos ainda na raiz permanecem na fila normal. As novas capacitações técnicas são vinculadas à Trilha TIC e ao Radar apenas quando título, carga e evidência correspondem; os tópicos de formação aparecem separados das competências profissionais no perfil, com traduções EN. A ordenação do Radar considera continuidade temática, sem criar ofertas ou alterar prioridades manuais. A seleção curricular técnica reconhece LPR, CFTV, CLP e IHM. Nenhum dado de emissor ou certificado ilegível é inventado.

V2.1.1 — Compartilhamento: a primeira geração de link com anexos por sessão executa a homologação fictícia automaticamente antes de ler ou transmitir documentos reais. Uma falha mantém o envio de documentos bloqueado, com instruções e opção explícita de limpar a seleção e revisar o perfil sem anexos. Diagnósticos manuais continuam disponíveis. A regra de anexos foi reparada no repositório, mas precisa ser implantada no projeto Firebase career-lab-share com o UID existente do proprietário; nunca publique o marcador REPLACE_WITH_OWNER_UID. A expiração, revogação, restrição de gravação ao proprietário e bloqueio de listagem anônima foram preservados.

### Implantação de regras por OIDC
O workflow manual Publicar regras do Firebase usa a identidade dedicada, limitada a career-lab-share e ao workflow na branch main. A opção publish desmarcada cria um ruleset candidato validado, sem alterar a versão ativa. A opção marcada compila, confirma que a versão ativa não mudou e publica, preservando o UID literal recuperado das regras existentes e registrando a referência anterior para restauração pelo console. Escopos desconhecidos ou UID ambíguo interrompem a operação. Nenhuma chave permanente ou UID é gravado no repositório. O teste fictício do aplicativo continua obrigatório para validar o comportamento real dos anexos.

V2.2.0 — Selos e credenciais digitais: classificação opcional na ficha, galeria em Cursos com filtros, ícones vetoriais, imagem do emissor por URL HTTPS, aproveitamento, idioma, identificador e tipo de comprovação. O original segue criptografado na biblioteca existente. Nas novas projeções do currículo PT/EN, a categoria aparece sem confundir módulo com certificação profissional; URL de comprovação, arte do emissor e ID só são projetados quando autorizados na ficha. A transcrição oficial não é uma validação individual. O atalho de conquista exige conferência, usa a carga do Radar, preserva o estado de RH, recusa correspondências ambíguas e exige Salvar no cofre. Nenhuma informação pessoal está no código público.

V2.3.0 — Cursos e Certificados unificados: pesquisa por curso, instituição e nome de arquivo; filtros e visualizações de cursos, credenciais, documentos e organização; acesso ao comprovante diretamente na linha. Conclusão, original arquivado e RH são controles independentes. Registre a entrega somente após envio real; organizar documentos exige aprovação explícita e o agente atualizado, ou use envio individual no site sem alterar RH. A revisão reconhece os metadados públicos do módulo Microsoft Learn de 37 minutos sem presumir conclusão ou nota. Após confirmação e original arquivado, o currículo e a esfera exibem quatro temas introdutórios de IA com evidência por curso, separados das competências profissionais. Nenhum dado pessoal é incorporado ao shell público.


V2.3.4 — Auditoria privada de credenciais: após desbloqueio, a conferência existente examina o texto dos PDFs originais e sua integridade. Auditoria → Revisar credenciais do acervo repete a conferência sob demanda, inclusive após sincronismo. Só completa metadados ausentes com evidência explícita; participação tem tipo próprio e não entra na vitrine de selos digitais. Classificações existentes e horas, RH, datas e vínculos não são alterados; diferenças de nome, emissor, data, carga, tipo ou idioma são sinalizadas. Imagens ou PDFs sem texto precisam de revisão visual; o idioma do documento não prova o de instrução. A importação individual e em lote sugere tipos somente a partir do conteúdo disponível. Nenhuma autenticação externa de emissor é presumida. As informações pessoais e o relatório permanecem no contexto privado do cofre desbloqueado, e o texto extraído não é armazenado na auditoria.

### Conferência local de credenciais (2.3.5)
Em Auditoria, a revisão padrão prioriza fichas sem tipo e grava cada classificação validada. A revisão completa permanece disponível. Para documentos digitalizados, a conferência visual pode ser importada em JSON privado (`schema: 1`, `documents` com `sha256`, `kind` ou `null` para documento complementar, `hold` opcional e `observation` opcional). A prévia confere os hashes com os originais ativos vinculados exclusivamente a cada ficha; preserva tipos existentes e registra ressalvas no cofre. Nenhum arquivo ou chave é publicado. A conferência de conteúdo não substitui autenticação do emissor. Declarações de participação possuem classificação própria, e não entram na vitrine de selos digitais.
