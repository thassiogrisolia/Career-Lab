import type {ProfilePresentation} from './profileShare.ts';
export type ProfileLanguage='pt'|'en';
export type TranslationEntry={source:string;english:string};
const labels:Record<string,string>={
"Tecnologia da Informação":"Information Technology",
"Automação e concessões rodoviárias":"Automation and highway concessions",
"Infraestrutura e telecomunicações":"Infrastructure and telecommunications",
"Gestão administrativa e hospitalar":"Administrative and hospital management",
"Docência":"Teaching",
"Produção audiovisual":"Audiovisual production",
"Compra de combustíveis":"Fuel procurement",
"Recrutamento e contratação":"Recruitment and hiring",
"Departamento pessoal":"Human resources administration",
"Gestão hospitalar":"Hospital management",
"Filmagem com drones":"Drone videography",
"Portões eletrônicos":"Electronic gates",
"Grupos geradores":"Generator sets",
"Servidores de impressão":"Print servers",
"Câmeras Speed Dome":"Speed dome cameras",
"Gestão de fornecedores":"Supplier management",
"Gestão de contratos":"Contract management",
"CFTV":"CCTV",
"Atualização de firmwares":"Firmware updates",
"Logística":"Logistics",
"Infraestrutura corporativa":"Corporate infrastructure",
"Planejamento de upgrades":"Upgrade planning",
"Docência em informática":"Computer science teaching",
"Balanças digitais Toledo":"Toledo digital scales",
"SAT — Sistema de Análise de Tráfego":"SAT — Traffic Analysis System",
"Sistemas de Análise de Tráfego (SAT)":"Traffic Analysis Systems (SAT)",
"PLC FX5 Mitsubishi":"Mitsubishi FX5 PLC",
"Suporte N2":"Level 2 support",
"Suporte N1":"Level 1 support",
"Segurança da informação":"Information security",
"Banco de dados":"Databases",
"Análise de dados":"Data analysis",
"Inteligência artificial":"Artificial intelligence",
"Desenvolvimento de software":"Software development",
"Redes de computadores":"Computer networks",
"Gestão de TI":"IT management",
"Gestão de projetos":"Project management",
"Gestão de pessoas":"People management",
"Gestão financeira":"Financial management",
"Gestão de estoques":"Inventory management",
"Faturamento":"Billing",
"Compras":"Procurement",
"Monitoramento":"Monitoring",
"Manutenção preventiva":"Preventive maintenance",
"Manutenção corretiva":"Corrective maintenance",
"Automação":"Automation",
"Telecomunicações":"Telecommunications",
"Telefonia IP":"IP telephony",
"Radiocomunicação":"Radio communications",
"Redutores de velocidade":"Speed reducers",
"Detectores de altura":"Height detectors",
"Painéis de Mensagem Variável (PMV)":"Variable message signs (VMS)",
"Sinalização":"Signaling",
"Sensores":"Sensors",
"Cancelas":"Barrier gates",
"Semáforos":"Traffic lights",
"TIC e dados":"ICT and data",
"Segurança e Operação":"Safety and Operations",
"Gestão e liderança":"Management and leadership",
"Ensino Fundamental":"Elementary and lower secondary education",
"Ensino Médio":"Upper secondary education",
"Licenciatura Plena em Computação":"Teaching degree in Computing",
"A confirmar":"To be confirmed",
"Concluído":"Completed",
"Em andamento":"In progress",
"Presencial":"In person",
"Carga horária não informada":"Duration not specified",
"Concluído — sem certificação emitida (autodeclarado)":"Completed — no certificate issued (self-reported)",
"Básico":"Basic",
"Avançado":"Advanced",
"Fluente":"Fluent",
"Júnior":"Junior",
"Pleno":"Mid-level",
"Sênior":"Senior",
"Técnico Sênior":"Senior technician",
 "competências":"skills","conexões":"connections",
 "Sobre": "Professional summary",
 "Áreas de atuação profissional": "Professional focus areas",
 "Experiência profissional": "Professional experience",
 "Resultados e realizações": "Achievements and results",
 "Projetos em destaque": "Selected projects",
 "Formação acadêmica": "Education",
 "Treinamentos técnicos não certificados": "Technical training without certification",
 "Competências": "Skills",
 "Idiomas": "Languages",
 "Publicações e pesquisas": "Publications and research",
 "Voluntariado e atividades complementares": "Volunteering and additional activities",
 "Reconhecimentos e vivências": "Recognition and activities",
 "Recomendações profissionais": "Professional recommendations",
 "Capacitações concluídas": "Completed training courses",
 "Formação continuada": "Continuing education",
 "Áreas de capacitação": "Training areas",
 "Capacitações em destaque": "Featured training",
 "Licenças, certificados e capacitações": "Licenses, certificates and training",
 "Treinamentos ministrados": "Training delivered",
 "Atual": "Present",
 "Portfólio": "Portfolio",
 "Perfil profissional": "Professional profile",
 "A classificar": "Uncategorized",
 "CH não informada": "Duration not specified",
 "Promoção profissional": "Career promotion",
 "MAPA DE COMPETÊNCIAS": "SKILLS MAP",
 "Capacidade técnica e visão de negócio": "Technical expertise and business insight",
 "Competências declaradas, organizadas por aplicação profissional.": "Declared skills grouped by professional application.",
 "Áreas": "Areas",
 "Pesquisar competências": "Search skills",
 "Todas as áreas": "All areas",
 "Nenhuma competência encontrada.": "No skills found.",
 "Agrupamento por afinidade de aplicação; não representa nível de proficiência nem certificação.": "Grouped by application; this does not indicate proficiency or certification.",
 "Esfera de inter-relações das competências": "Interactive skills network",
 "MAPA 3D DE INTERCONEXÕES": "3D CONNECTION MAP",
 "Explore como conhecimentos técnicos, operacionais e gerenciais se complementam.": "Explore how technical, operational and management skills complement one another.",
 "Área": "Area",
 "Filtrar esfera por área": "Filter network by area",
 "Pausar rotação": "Pause rotation",
 "Girar automaticamente": "Auto-rotate",
 "Restaurar visualização": "Reset view",
 "Somente relações de aplicação": "Application relationships only",
 "Esfera interativa. Arraste para girar ou use as setas.": "Interactive sphere. Drag to rotate or use arrow keys.",
 "Arraste para girar · clique para explorar · setas do teclado para navegar": "Drag to rotate · click to explore · use arrow keys to navigate",
 "CONEXÕES EM FOCO": "CONNECTIONS IN FOCUS",
 "Nenhuma relação sugerida com as competências cadastradas.": "No suggested connections with registered skills.",
 "Limpar seleção": "Clear selection",
 "Explore seu repertório": "Explore the skills network",
 "Selecione uma competência para iluminar suas conexões e entender a aplicação conjunta.": "Select a skill to highlight its connections and explore how they relate.",
 "Selecionar competência": "Select a skill",
 "Escolha uma competência": "Choose a skill",
 "Linhas contínuas: relações de aplicação sugeridas. Linhas pontilhadas: afinidade de área. As conexões são temáticas, não atestam experiência conjunta nem nível de proficiência.": "Solid lines: suggested application relationships. Dotted lines: shared domain. Connections are thematic, not proof of combined experience or proficiency.",
 "Infraestrutura, redes e telecomunicações": "Infrastructure, networks and telecommunications",
 "Conectividade, disponibilidade e sustentação de ambientes tecnológicos.": "Connectivity, availability and technology operations.",
 "Automação e sistemas operacionais": "Automation and operational systems",
 "Integração entre tecnologia, equipamentos e processos de campo.": "Integration of technology, equipment and field processes.",
 "Sistemas, dados e transformação digital": "Systems, data and digital transformation",
 "Soluções de software, informação e melhoria de processos.": "Software, information and process improvement solutions.",
 "Operações de TI e gestão de serviços": "IT operations and service management",
 "Continuidade, atendimento técnico e qualidade operacional.": "Continuity, technical support and operational quality.",
 "Gestão, estratégia e liderança": "Management, strategy and leadership",
 "Planejamento, coordenação e gestão orientada a resultados.": "Planning, coordination and results-oriented management.",
 "Gestão administrativa e negócios": "Business and administrative management",
 "Controles corporativos, recursos e processos de negócio.": "Corporate controls, resources and business processes.",
 "Competências complementares": "Additional skills",
 "Outras experiências e conhecimentos registrados no perfil.": "Other documented experience and knowledge.",
 "Topologia e conectividade óptica": "Optical topology and connectivity",
 "Comunicação operacional e conectividade": "Operational communication and connectivity",
 "Integração temática de sistemas rodoviários e automação": "Road systems and automation integration",
 "Integração de telecomunicações": "Telecommunications integration",
 "Instrumentação e automação de pesagem": "Weighing instrumentation and automation",
 "Integração de dispositivos de campo": "Field device integration",
 "Comunicação e integração de equipamentos": "Equipment communication and integration",
 "Sustentação de ambientes e atendimento técnico": "Technology operations and technical support",
 "Disponibilidade de ambientes corporativos": "Corporate system availability",
 "Soluções digitais aplicadas à operação": "Digital solutions for operations",
 "Controles e informação financeira": "Financial controls and information",
 "Integração de processos administrativos": "Administrative process integration",
 "Planejamento e alinhamento de recursos tecnológicos": "Technology resource planning and alignment",
 "Disponibilidade e segurança de redes": "Network availability and security",
 "Tratamento e aplicação de dados": "Data processing and application",
 "Fibra óptica": "Fiber optics",
 "Anel óptico": "Optical ring",
 "Redes": "Networks",
 "Suporte N1 e N2": "Level 1 and 2 support",
 "Hardware e periféricos": "Hardware and peripherals",
 "Técnico": "Technician",
 "Técnico Júnior": "Junior technician",
 "Técnico Pleno": "Mid-level technician",
 "Inglês": "English",
 "Português": "Portuguese",
 "Espanhol": "Spanish",
 "Nativo": "Native",
 "Intermediário": "Intermediate"
};
export function profileText(value:string,lang:ProfileLanguage,entries:TranslationEntry[]=[]):string{
 if(lang==='pt'||!value)return value;
 const custom=entries.find(e=>e.source===value)?.english.trim();
 if(custom)return custom;
 if(value.startsWith('Afinidade de área: '))return 'Shared domain: '+profileText(value.slice('Afinidade de área: '.length),lang,entries);
 if(Object.prototype.hasOwnProperty.call(labels,value))return labels[value];
 const lower=value.trim().toLocaleLowerCase('pt-BR');
 const equivalent=Object.keys(labels).find(k=>k.toLocaleLowerCase('pt-BR')===lower);
 if(equivalent)return labels[equivalent];
 if(/^\d{2}\/\d{2}\/\d{4}$/.test(value)){const [d,m,y]=value.split('/');return m+'/'+d+'/'+y;}
 if(/^\d+ h\/a$/.test(value))return value.replace(' h/a',' class hours');
 if(value.includes(' · '))return value.split(' · ').map(v=>profileText(v,lang,entries)).join(' · ');
 if(value.includes(' — '))return value.split(' — ').map(v=>profileText(v,lang,entries)).join(' — ');
 return value;
}
export function translatableProfileText(cv:ProfilePresentation):string[]{
 const values=[cv.headline,...cv.sections.flatMap(s=>s.lines),...cv.employment.flatMap(e=>[e.role,e.description,...(e.progression||[]).flatMap(p=>[p.role,p.description])]),...cv.groups.flatMap(g=>[g.name,...g.courses.flatMap(c=>[c.title,c.duration,c.date])]),...cv.featured.flatMap(c=>[c.title,c.duration,c.date]),...cv.taught.map(c=>c.line)];
 return [...new Set(values.filter(v=>v?.trim()))];
}
export function approvedProfileTranslations(cv:ProfilePresentation,entries:TranslationEntry[]=[]):TranslationEntry[]{
 const allowed=new Set(translatableProfileText(cv));
 return entries.filter(e=>allowed.has(e.source)&&typeof e.english==='string'&&e.english.trim()).map(e=>({source:e.source,english:e.english.trim()}));
}

// The batch contains only the explicitly projected professional text, no state or document metadata.
export function translationBatch(cv:ProfilePresentation){
 const entries=cv.englishTranslations||[];
 return {schema:1,language:'en-US',entries:translatableProfileText(cv).map(source=>({source,english:entries.find(e=>e.source===source)?.english||((profileText(source,'en')!==source)?profileText(source,'en'):'')}))};
}
export function mergeTranslationBatch(cv:ProfilePresentation,existing:TranslationEntry[],raw:string):TranslationEntry[]{
 const data=JSON.parse(raw);
 if(data?.schema!==1||data?.language!=='en-US'||!Array.isArray(data.entries)||data.entries.length>10000)throw Error('Formato de traduções inválido.');
 const allowed=new Set(translatableProfileText(cv)),next=new Map(existing.map(e=>[e.source,e.english]));
 let accepted=0;
 for(const e of data.entries){
  if(!e||typeof e.source!=='string'||typeof e.english!=='string'||e.english.length>20000)throw Error('Entrada de tradução inválida.');
  if(!allowed.has(e.source))throw Error('O arquivo contém textos que não correspondem ao perfil atual. Exporte novamente.');
  if(e.english.trim()){next.set(e.source,e.english.trim());accepted++;}
 }
 if(!accepted)throw Error('Nenhuma tradução preenchida no arquivo.');
 return Array.from(next,([source,english])=>({source,english}));
}
