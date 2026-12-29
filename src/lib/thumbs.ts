/**
 * What each course thumbnail shows: the name people search for, written in its usual casing, and an
 * original icon for the subject. Technology names are plain text (nominative use); no logos.
 */
export type Glyph =
  | 'code' | 'braces' | 'terminal' | 'chip' | 'gpu' | 'database' | 'graph' | 'brain' | 'agent' | 'arm'
  | 'shield' | 'lock' | 'books' | 'chart' | 'sigma' | 'gear' | 'wrench' | 'cloud' | 'rocket' | 'globe'
  | 'phone' | 'branch' | 'plug' | 'layers' | 'web' | 'palette' | 'compass' | 'message' | 'ruler' | 'flow'
  | 'cube' | 'bolt' | 'fn' | 'text' | 'sparkles' | 'puzzle' | 'speech' | 'plusminus' | 'briefcase'
  | 'play' | 'container' | 'key';

export const THUMBS: Record<string, { label: string; glyph: Glyph }> = {
  // languages
  python: { label: 'Python', glyph: 'code' },
  'python-functions': { label: 'Python Functions', glyph: 'fn' },
  javascript: { label: 'JavaScript', glyph: 'braces' },
  typescript: { label: 'TypeScript', glyph: 'braces' },
  java: { label: 'Java', glyph: 'code' },
  kotlin: { label: 'Kotlin', glyph: 'code' },
  php: { label: 'PHP', glyph: 'code' },
  cpp: { label: 'C++', glyph: 'code' },
  cuda: { label: 'CUDA', glyph: 'gpu' },
  // web, mobile, frameworks
  html: { label: 'HTML', glyph: 'globe' },
  css: { label: 'CSS', glyph: 'palette' },
  react: { label: 'React', glyph: 'layers' },
  backend: { label: 'Backend APIs', glyph: 'database' },
  android: { label: 'Android', glyph: 'phone' },
  'ios-swift': { label: 'iOS & Swift', glyph: 'phone' },
  pydantic: { label: 'Pydantic', glyph: 'shield' },
  'hugging-face': { label: 'Hugging Face', glyph: 'cube' },
  langchain: { label: 'LangChain', glyph: 'flow' },
  // data and databases
  sql: { label: 'SQL', glyph: 'database' },
  postgresql: { label: 'PostgreSQL', glyph: 'database' },
  neo4j: { label: 'Neo4j', glyph: 'graph' },
  'data-science': { label: 'Data Science', glyph: 'chart' },
  statistics: { label: 'Statistics', glyph: 'chart' },
  'ml-math': { label: 'ML Maths', glyph: 'sigma' },
  'web-scraping': { label: 'Web Scraping', glyph: 'web' },
  // AI
  'ai-fundamentals': { label: 'AI Fundamentals', glyph: 'brain' },
  'machine-learning': { label: 'Machine Learning', glyph: 'brain' },
  'deep-learning': { label: 'Deep Learning', glyph: 'graph' },
  transformers: { label: 'Transformers', glyph: 'text' },
  'prompt-engineering': { label: 'Prompting', glyph: 'message' },
  'llm-apis': { label: 'LLM APIs', glyph: 'plug' },
  'openai-platform': { label: 'OpenAI API', glyph: 'plug' },
  rag: { label: 'RAG', glyph: 'books' },
  graphrag: { label: 'GraphRAG', glyph: 'puzzle' },
  'ai-evaluations': { label: 'AI Evals', glyph: 'ruler' },
  guardrails: { label: 'Guardrails', glyph: 'shield' },
  'inference-engineering': { label: 'Inference', glyph: 'bolt' },
  mlops: { label: 'MLOps', glyph: 'container' },
  sagemaker: { label: 'SageMaker', glyph: 'cloud' },
  // agents
  'ai-agents': { label: 'AI Agents', glyph: 'agent' },
  'agentic-engineering': { label: 'Agentic AI', glyph: 'agent' },
  'agentic-security': { label: 'Agent Security', glyph: 'lock' },
  'ai-workflows': { label: 'AI Workflows', glyph: 'flow' },
  mcp: { label: 'MCP', glyph: 'plug' },
  // cloud, tools, hardware
  deployment: { label: 'DevOps', glyph: 'rocket' },
  terraform: { label: 'Terraform', glyph: 'layers' },
  networking: { label: 'Networking', glyph: 'globe' },
  security: { label: 'Cybersecurity', glyph: 'key' },
  git: { label: 'Git & GitHub', glyph: 'branch' },
  vscode: { label: 'VS Code', glyph: 'code' },
  ides: { label: 'IDEs', glyph: 'wrench' },
  terminal: { label: 'Terminal', glyph: 'terminal' },
  mechatronics: { label: 'Mechatronics', glyph: 'arm' },
  // starts and schools
  'start-here': { label: 'Start Here', glyph: 'compass' },
  'kids-coding': { label: 'My First Python', glyph: 'sparkles' },
  'cambridge-esl': { label: 'English', glyph: 'speech' },
  'cambridge-maths': { label: 'Primary Maths', glyph: 'plusminus' },
  'kids-zone': { label: 'Kids Zone', glyph: 'play' },
  'graph-lab': { label: 'Graph Lab', glyph: 'briefcase' },
  mandarin: { label: 'Mandarin 中文', glyph: 'speech' },
  'english-zh': { label: '学英语 English', glyph: 'speech' },
};

/** The thumbnail for a course; unknown ids fall back to the title and a code icon. */
export function thumbFor(id: string, title: string): { label: string; glyph: Glyph } {
  return THUMBS[id] ?? { label: title, glyph: 'code' };
}
