// Dados do cenário-base. Fonte: Career_Circles_Modelo_Principal_Revisado_v2.xlsx (abas 01, 02 e 03).
// Perfis e capacidades são SIMULADOS para fins didáticos.

export const PATHS = [
  { id: 'mentee', name: 'Mentee', short: 'Mentee', color: '#264653', desc: 'Receber mentoria de alguém mais experiente. O par mentor–mentee continua sendo definido pelo sistema Avature.' },
  { id: 'mentor', name: 'Mentor', short: 'Mentor', color: '#1F7A70', desc: 'Passar a orientar outros colaboradores. Exige experiência e critério de mentor.' },
  { id: 'lider', name: 'Líder CC', short: 'Líder', color: '#8A6D0F', desc: 'Conduzir uma roda do próprio Career Circles. Exige pré-requisito de liderança.' },
  { id: 'training', name: 'Training Path', short: 'Training', color: '#B4521C', desc: 'Seguir uma trilha de formação estruturada (capacidade tratada de forma agregada).' },
  { id: 'market', name: 'Project Marketplace', short: 'Marketplace', color: '#B23A26', desc: 'Trabalhar num projeto temporário em outra área. Sazonal: só abre no Ciclo 1.' },
];

export const OBJECTIVES = [
  { en: 'Develop in current role', pt: 'Crescer na função atual', A: [90, 55, 50, 95, 65] },
  { en: 'Develop to the next level in career ladder', pt: 'Subir de nível na carreira', A: [90, 75, 80, 80, 65] },
  { en: 'Strategies to manage time, workload and competing priorities', pt: 'Gestão de tempo e prioridades', A: [75, 50, 55, 95, 45] },
  { en: 'Strategies to build networks and relationships', pt: 'Networking', A: [85, 90, 88, 60, 78] },
  { en: 'Strategies to explore leadership growth', pt: 'Liderança', A: [85, 90, 95, 65, 70] },
  { en: 'Strategies to move to another division or function', pt: 'Mudar de área', A: [85, 55, 55, 80, 95] },
  { en: 'Strategies to develop a regional and/or global perspective', pt: 'Visão regional/global', A: [80, 75, 70, 78, 95] },
];

// obj = índice em OBJECTIVES; I = interesse (0–5); R = pré-requisito (0/1); D = disponibilidade
export const PEOPLE = [
  { id: 'CC001', group: 'C1-G01', lang: 'English', region: 'Canada', job: 'Pre-Sales Support', obj: 0, D: 1, I: [2, 4, 1, 4, 5], R: [1, 0, 0, 0, 1] },
  { id: 'CC002', group: 'C1-G01', lang: 'English', region: 'United Kingdom and Ireland', job: 'Software Development', obj: 1, D: 1, I: [4, 4, 1, 2, 3], R: [1, 1, 1, 1, 1] },
  { id: 'CC003', group: 'C1-G01', lang: 'English', region: 'Central Europe', job: 'Technical Support Engineering', obj: 0, D: 1, I: [1, 2, 5, 5, 0], R: [1, 0, 0, 1, 1] },
  { id: 'CC004', group: 'C1-G01', lang: 'English', region: 'USA', job: 'Consulting', obj: 3, D: 1, I: [4, 5, 5, 3, 1], R: [1, 1, 0, 1, 1] },
  { id: 'CC005', group: 'C1-G02', lang: 'English', region: 'United Kingdom and Ireland', job: 'Software Development Testing', obj: 5, D: 1, I: [3, 1, 2, 2, 5], R: [1, 1, 0, 1, 1] },
  { id: 'CC006', group: 'C1-G02', lang: 'English', region: 'USA', job: 'Procurement', obj: 0, D: 1, I: [4, 3, 5, 1, 3], R: [1, 1, 0, 1, 1] },
  { id: 'CC007', group: 'C1-G02', lang: 'English', region: 'United Kingdom and Ireland', job: 'Software Development', obj: 1, D: 1, I: [4, 1, 1, 4, 5], R: [1, 1, 0, 1, 1] },
  { id: 'CC008', group: 'C1-G02', lang: 'English', region: 'Australia and New Zealand', job: 'Technical Consulting', obj: 1, D: 1, I: [3, 2, 2, 4, 2], R: [1, 1, 1, 0, 0] },
  { id: 'CC009', group: 'C1-G03', lang: 'English', region: 'Middle East, Turkey and Africa', job: 'Alliance Management', obj: 0, D: 1, I: [1, 1, 4, 1, 2], R: [1, 1, 1, 1, 1] },
  { id: 'CC010', group: 'C1-G03', lang: 'English', region: 'South Western Europe', job: 'Architecture', obj: 1, D: 1, I: [3, 3, 1, 1, 1], R: [1, 1, 0, 1, 1] },
  { id: 'CC011', group: 'C1-G03', lang: 'English', region: 'USA', job: 'Consulting', obj: 3, D: 1, I: [2, 0, 4, 4, 2], R: [1, 0, 1, 1, 1] },
  { id: 'CC012', group: 'C1-G03', lang: 'English', region: 'South Asia', job: 'Field Sales - Direct', obj: 5, D: 0, I: [3, 1, 3, 4, 5], R: [1, 1, 1, 1, 1] },
  { id: 'CC013', group: 'C1-G04', lang: 'Portuguese', region: 'USA', job: 'Bid Management', obj: 4, D: 1, I: [3, 4, 3, 5, 2], R: [1, 0, 0, 1, 0] },
  { id: 'CC014', group: 'C1-G04', lang: 'Portuguese', region: 'USA', job: 'Communications', obj: 1, D: 1, I: [5, 1, 0, 4, 4], R: [1, 1, 0, 0, 0] },
  { id: 'CC015', group: 'C1-G04', lang: 'Portuguese', region: 'Latin America', job: 'Training Operations', obj: 0, D: 1, I: [1, 3, 5, 1, 1], R: [0, 1, 1, 1, 0] },
  { id: 'CC016', group: 'C1-G04', lang: 'Portuguese', region: 'United Kingdom and Ireland', job: 'Software Development', obj: 1, D: 1, I: [4, 0, 0, 4, 5], R: [1, 1, 0, 1, 1] },
];

export const BASE = {
  weights: [0.5, 0.35, 0.15],
  imin: 1,
  cycle: 1,
  marketCycle: 1,
  penalty: 1700,
  cap: [4, 2, 2, 5, 2],
};

export const SCENARIOS = [
  { id: 'S0', name: 'Cenário-base', change: 'Parâmetros originais', params: {} },
  { id: 'S1', name: 'Menos mentoria', change: 'Mentee 4→2, Mentor 2→1', params: { cap: [2, 1, 2, 5, 2] } },
  { id: 'S2', name: 'Mais formação', change: 'Training Path 5→9', params: { cap: [4, 2, 2, 9, 2] } },
  { id: 'S3', name: 'Marketplace fechado', change: 'Ciclo 2 (janela do Marketplace fechada)', params: { cycle: 2 } },
  { id: 'S4', name: 'Interesse prioritário', change: 'Pesos 60% / 25% / 15%', params: { weights: [0.6, 0.25, 0.15] } },
  { id: 'S5', name: 'Menos vagas gerais', change: 'Vagas 3/1/1/3/0', params: { cap: [3, 1, 1, 3, 0] } },
];

export const LINKS = {
  planilha: 'https://drive.google.com/file/d/1CcC66sPyd-W6XqJ8tmSOv0cLrburvVMu/view',
  relatorio: 'https://docs.google.com/document/d/1cvzas8U_NpfwVHN73IB9PxGzILUkCdgqgzrjEVeYm4o/edit',
  apresentacao: 'https://docs.google.com/presentation/d/1EFVykD8gwArKQDs6A9J-Bl1uF49jCwSIA7XZTToMEV8/edit',
  video: 'https://drive.google.com/file/d/1xvljvbveway8Trc1UVykRy-2jET4k6EC/view',
  pasta: 'https://drive.google.com/drive/folders/1PQzN8FbByHmlGU0JqMi-p5yvTheKKguo',
  referencia: 'https://doi.org/10.1016/j.ejor.2022.08.008',
};
