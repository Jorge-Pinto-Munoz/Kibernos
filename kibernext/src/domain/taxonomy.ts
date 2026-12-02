// Taxonomía de capacidades: familias, tecnologías, relaciones y sinónimos.
// En producción las familias se derivan de los datos reales (ver familiesInUse en selectors).

export const FAMILIES = [
  'Software Development', 'Frontend', 'Backend', 'Full Stack', 'QA & Automation', 'Data & Analytics',
  'Artificial Intelligence', 'Cloud', 'DevOps', 'Cybersecurity', 'Infrastructure', 'Architecture',
  'Business Analysis', 'Project Management', 'Product Management', 'UX/UI',
] as const;

export interface TechDef { name: string; family: string; related: string[]; aliases: string[] }
const t = (name: string, family: string, related: string[] = [], aliases: string[] = []): TechDef => ({ name, family, related, aliases });

export const TECHS: TechDef[] = [
  t('Java', 'Backend', ['Spring Boot', 'Microservicios', 'Oracle', 'APIs REST', 'Kafka'], ['java']),
  t('Spring Boot', 'Backend', ['Java', 'Microservicios', 'APIs REST'], ['spring', 'springboot', 'spring boot']),
  t('Microservicios', 'Architecture', ['Java', 'Spring Boot', 'Kafka', 'Docker', 'Kubernetes', 'APIs REST'], ['microservicio', 'microservices', 'microservicios']),
  t('APIs REST', 'Backend', ['Java', 'Node.js', '.NET', 'Postman', 'Microservicios'], ['api', 'apis', 'rest', 'api rest', 'servicios web']),
  t('Oracle', 'Data & Analytics', ['Java', 'SQL', 'PL/SQL'], ['oracle', 'oracle db']),
  t('PL/SQL', 'Data & Analytics', ['Oracle', 'SQL'], ['plsql', 'pl/sql']),
  t('SQL', 'Data & Analytics', ['Oracle', 'PostgreSQL', 'SQL Server', 'Power BI'], ['sql', 'bases de datos', 'base de datos']),
  t('SQL Server', 'Data & Analytics', ['SQL', '.NET'], ['sql server', 'sqlserver']),
  t('PostgreSQL', 'Data & Analytics', ['SQL', 'Node.js', 'Python'], ['postgres', 'postgresql']),
  t('Kafka', 'Architecture', ['Java', 'Microservicios', 'Spark'], ['kafka', 'mensajería', 'eventos']),
  t('.NET', 'Backend', ['C#', 'SQL Server', 'Azure', 'APIs REST'], ['.net', 'dotnet', 'net core']),
  t('C#', 'Backend', ['.NET'], ['c#', 'csharp']),
  t('Node.js', 'Backend', ['TypeScript', 'APIs REST', 'PostgreSQL', 'GraphQL'], ['node', 'nodejs', 'node.js']),
  t('Python', 'Backend', ['FastAPI', 'Pandas', 'Airflow', 'PyTorch'], ['python']),
  t('FastAPI', 'Backend', ['Python', 'APIs REST'], ['fastapi']),
  t('GraphQL', 'Backend', ['Node.js', 'React'], ['graphql']),
  t('React', 'Frontend', ['TypeScript', 'Next.js', 'Jest'], ['react', 'reactjs']),
  t('Next.js', 'Frontend', ['React', 'TypeScript'], ['next', 'nextjs', 'next.js']),
  t('Angular', 'Frontend', ['TypeScript', 'RxJS'], ['angular']),
  t('RxJS', 'Frontend', ['Angular'], ['rxjs']),
  t('TypeScript', 'Frontend', ['React', 'Angular', 'Node.js'], ['typescript', 'ts']),
  t('Jest', 'Frontend', ['React', 'Cypress'], ['jest']),
  t('Kotlin', 'Software Development', ['Android'], ['kotlin']),
  t('Flutter', 'Software Development', ['Dart'], ['flutter', 'móvil', 'mobile', 'apps móviles']),
  t('COBOL', 'Software Development', ['Mainframe', 'DB2'], ['cobol']),
  t('Mainframe', 'Software Development', ['COBOL', 'DB2'], ['mainframe', 'host', 'legacy']),
  t('DB2', 'Data & Analytics', ['COBOL', 'Mainframe'], ['db2']),
  t('Selenium', 'QA & Automation', ['Java', 'Cypress', 'Playwright'], ['selenium']),
  t('Cypress', 'QA & Automation', ['Selenium', 'Playwright', 'Jest'], ['cypress']),
  t('Playwright', 'QA & Automation', ['Cypress', 'Selenium'], ['playwright']),
  t('Postman', 'QA & Automation', ['APIs REST', 'Karate'], ['postman', 'pruebas de api', 'pruebas de apis']),
  t('Karate', 'QA & Automation', ['Postman', 'APIs REST', 'Java'], ['karate']),
  t('JMeter', 'QA & Automation', ['k6'], ['jmeter', 'pruebas de carga', 'performance', 'rendimiento']),
  t('k6', 'QA & Automation', ['JMeter'], ['k6']),
  t('Automatización de pruebas', 'QA & Automation', ['Selenium', 'Cypress', 'Playwright', 'Postman', 'Karate'], ['automatizar pruebas', 'automatización de pruebas', 'qa', 'testing', 'pruebas automatizadas', 'automatizar qa', 'automatizar mis procesos de qa']),
  t('Spark', 'Data & Analytics', ['Python', 'Airflow', 'Kafka'], ['spark', 'pyspark']),
  t('Airflow', 'Data & Analytics', ['Python', 'Spark'], ['airflow']),
  t('Azure Data Factory', 'Data & Analytics', ['Azure', 'SQL Server'], ['data factory', 'adf']),
  t('Power BI', 'Data & Analytics', ['SQL', 'DAX'], ['power bi', 'powerbi', 'bi', 'dashboards']),
  t('DAX', 'Data & Analytics', ['Power BI'], ['dax']),
  t('Pandas', 'Data & Analytics', ['Python'], ['pandas']),
  t('Ingeniería de datos', 'Data & Analytics', ['Spark', 'Airflow', 'SQL', 'Oracle'], ['ingeniería de datos', 'data engineering', 'etl', 'pipelines de datos', 'equipo de datos', 'datos']),
  t('PyTorch', 'Artificial Intelligence', ['Python', 'LLM'], ['pytorch']),
  t('LLM', 'Artificial Intelligence', ['RAG', 'LangChain', 'Python'], ['llm', 'ia generativa', 'inteligencia artificial', 'ia', 'gpt']),
  t('RAG', 'Artificial Intelligence', ['LLM', 'LangChain'], ['rag']),
  t('LangChain', 'Artificial Intelligence', ['LLM', 'RAG', 'Python'], ['langchain']),
  t('AWS', 'Cloud', ['Terraform', 'Lambda', 'Docker'], ['aws', 'amazon web services']),
  t('Lambda', 'Cloud', ['AWS'], ['lambda', 'serverless']),
  t('Azure', 'Cloud', ['.NET', 'Azure DevOps', 'Terraform'], ['azure']),
  t('Azure DevOps', 'DevOps', ['Azure', 'CI/CD'], ['azure devops', 'ado']),
  t('Terraform', 'Cloud', ['AWS', 'Azure', 'Kubernetes'], ['terraform', 'iac', 'infraestructura como código']),
  t('Docker', 'DevOps', ['Kubernetes', 'Microservicios'], ['docker', 'contenedores']),
  t('Kubernetes', 'DevOps', ['Docker', 'Terraform', 'Microservicios'], ['kubernetes', 'k8s']),
  t('Jenkins', 'DevOps', ['CI/CD', 'Docker'], ['jenkins']),
  t('GitLab CI', 'DevOps', ['CI/CD'], ['gitlab', 'gitlab ci']),
  t('CI/CD', 'DevOps', ['Jenkins', 'GitLab CI', 'Azure DevOps'], ['ci/cd', 'cicd', 'pipelines', 'integración continua', 'devops']),
  t('Linux', 'Infrastructure', ['Docker', 'Redes'], ['linux']),
  t('VMware', 'Infrastructure', ['Linux', 'Windows Server'], ['vmware', 'virtualización']),
  t('Windows Server', 'Infrastructure', ['VMware'], ['windows server']),
  t('Redes', 'Infrastructure', ['Linux', 'Seguridad perimetral'], ['redes', 'networking']),
  t('SIEM', 'Cybersecurity', ['OWASP', 'ISO 27001'], ['siem', 'splunk', 'monitoreo de seguridad']),
  t('OWASP', 'Cybersecurity', ['Pentesting', 'SIEM'], ['owasp', 'seguridad de aplicaciones', 'appsec']),
  t('Pentesting', 'Cybersecurity', ['OWASP'], ['pentest', 'pentesting', 'hacking ético']),
  t('ISO 27001', 'Cybersecurity', ['SIEM'], ['iso 27001', 'iso27001', 'ciberseguridad', 'seguridad']),
  t('Seguridad perimetral', 'Cybersecurity', ['Redes'], ['firewall', 'seguridad perimetral']),
  t('Arquitectura de soluciones', 'Architecture', ['Microservicios', 'AWS', 'Kafka'], ['arquitectura', 'arquitectura de soluciones', 'modernizar', 'modernización']),
  t('Event-driven', 'Architecture', ['Kafka', 'Microservicios'], ['event driven', 'event-driven', 'arquitectura de eventos']),
  t('BPMN', 'Business Analysis', ['Levantamiento de requisitos'], ['bpmn', 'procesos']),
  t('Levantamiento de requisitos', 'Business Analysis', ['BPMN', 'Jira'], ['requisitos', 'análisis funcional', 'analista de negocio']),
  t('Jira', 'Business Analysis', ['Scrum'], ['jira']),
  t('Scrum', 'Project Management', ['Jira', 'Gestión de riesgos'], ['scrum', 'agile', 'ágil']),
  t('Gestión de riesgos', 'Project Management', ['Scrum', 'PMP'], ['riesgos']),
  t('PMP', 'Project Management', ['Gestión de riesgos'], ['pmp', 'project manager', 'jefe de proyecto']),
  t('Product Discovery', 'Product Management', ['Roadmapping', 'OKRs'], ['discovery', 'product discovery']),
  t('Roadmapping', 'Product Management', ['OKRs', 'Product Discovery'], ['roadmap', 'roadmapping']),
  t('OKRs', 'Product Management', ['Roadmapping'], ['okr', 'okrs']),
  t('Figma', 'UX/UI', ['Design Systems', 'Investigación de usuarios'], ['figma', 'diseño de interfaces']),
  t('Design Systems', 'UX/UI', ['Figma', 'React'], ['design system', 'design systems', 'sistema de diseño']),
  t('Investigación de usuarios', 'UX/UI', ['Figma'], ['user research', 'investigación de usuarios', 'ux research']),
];

export const TECH_BY_NAME: Record<string, TechDef> = Object.fromEntries(TECHS.map(x => [x.name, x]));
export const ALL_TECH_NAMES = TECHS.map(x => x.name);

export const INDUSTRIES = [
  'Servicios financieros', 'Seguros', 'Retail', 'Minería', 'Telecomunicaciones', 'Salud', 'Logística', 'Energía', 'Sector público', 'Educación',
];

// Sinónimos de industria para búsqueda semántica básica
export const INDUSTRY_ALIASES: Record<string, string[]> = {
  'Servicios financieros': ['banca', 'banco', 'bancaria', 'bancario', 'financiero', 'financiera', 'fintech', 'servicios financieros'],
  'Seguros': ['seguros', 'aseguradora'],
  'Retail': ['retail', 'comercio', 'e-commerce', 'ecommerce', 'tienda'],
  'Minería': ['minería', 'mineria', 'minera'],
  'Telecomunicaciones': ['telecom', 'telecomunicaciones', 'telco'],
  'Salud': ['salud', 'clínica', 'hospital'],
  'Logística': ['logística', 'logistica', 'transporte'],
  'Energía': ['energía', 'energia', 'eléctrica', 'utilities'],
  'Sector público': ['sector público', 'gobierno', 'público'],
  'Educación': ['educación', 'universidad'],
};

export const SENIORITY_ALIASES: Record<string, string[]> = {
  'Junior': ['junior', 'jr'],
  'Semi Senior': ['semi senior', 'semisenior', 'ssr', 'semi-senior'],
  'Senior': ['senior', 'sr'],
  'Lead': ['lead', 'líder técnico', 'lider tecnico', 'principal', 'tech lead'],
};

export function relatedTechs(name: string): string[] { return TECH_BY_NAME[name]?.related ?? []; }
