import { z } from "zod";

// Zod can validate without probing eval, including under the production CSP.
z.config({ jitless: true });

export const text = z.string().trim().min(1).max(2500);
const label = z.string().trim().min(1).max(120);
export const color = z.string().regex(/^#[a-fA-F0-9]{6}$/);
export const phone = z.string().regex(/^[1-9][0-9]{7,14}$/);
export const https = z.url({ protocol: /^https$/ }).refine((raw) => {
  try {
    const url = new URL(raw);
    return !url.username && !url.password;
  } catch {
    return false;
  }
}, "Use uma URL HTTPS sem credenciais.");
export const image = z
  .string()
  .max(500)
  .refine(
    (value) =>
      !value ||
      /^\/(?!\/)[\w/.-]+$/.test(value) ||
      https.safeParse(value).success,
  );
const appearance = z.object({
  blue: color,
  cyan: color,
  logo: image,
  photo: image,
});
export const sections = [
  "oferta",
  "servicos",
  "portfolio",
  "ferramentas",
  "sobre",
  "segmentos",
  "processo",
  "faq",
  "contato",
] as const;
export const toolKeys = [
  "simulador",
  "diagnostico",
  "calculadora",
  "whatsapp",
  "cartao",
  "orcamento",
  "raio-x",
] as const;
export const categories = [
  "Landing Pages",
  "Sites",
  "Sistemas web",
  "Ferramentas digitais",
  "Aplicativos",
  "Automações",
  "Inteligência artificial",
  "Dashboards",
  "Projetos experimentais",
];
export const segments = [
  "Design de sobrancelhas",
  "Corretores de imóveis",
  "Imobiliárias",
  "Corretores de seguros",
  "Estética",
  "Clínicas de estética",
  "Cabeleireiros",
  "Salões de beleza",
  "Barbearias",
  "Manicures",
  "Dentistas",
  "Médicos",
  "Psicólogos",
  "Advogados",
  "Arquitetos",
  "Engenheiros",
  "Fotografia",
  "Personal trainers",
  "Nutricionistas",
  "Eletricistas",
  "Encanadores",
  "Técnicos de informática",
  "Instaladores de ar-condicionado",
  "Empresas de energia solar",
  "Restaurantes",
  "Academias",
  "Pet shops",
  "Serviços profissionais",
  "Profissionais autônomos",
  "Empreendedores",
  "Empresas",
];
export const serviceSchema = z.object({
  name: label,
  description: text,
  icon: label,
  image,
  benefits: z.array(label).max(15),
  message: z.string().max(800),
  active: z.boolean(),
});
export const projectSchema = z.object({
  name: label,
  description: text,
  category: label,
  cover: image,
  gallery: z.array(image).max(12),
  technologies: z.array(label).max(15),
  features: z.array(label).max(15),
  demo: https.or(z.literal("")),
  github: https.or(z.literal("")),
  published: z.boolean(),
  featured: z.boolean(),
  example: z.boolean(),
});
export const promotionSchema = z
  .object({
    name: label,
    subtitle: label,
    description: text,
    price: z.number().int().nonnegative().max(100000000),
    active: z.boolean(),
    starts: z.iso.datetime({ offset: true }).or(z.literal("")),
    ends: z.iso.datetime({ offset: true }).or(z.literal("")),
    image,
    button: label,
    benefits: z.array(label).max(15),
  })
  .refine(
    (p) => !p.starts || !p.ends || Date.parse(p.starts) < Date.parse(p.ends),
    "O fim deve ser posterior ao início.",
  );
export const pageSchema = z.object({
  name: label,
  headline: text,
  intro: text,
  slogan: label,
  about: text,
  whatsapp: phone,
  appearance,
  promotion: promotionSchema,
  services: z.array(serviceSchema).max(40),
  projects: z.array(projectSchema).max(50),
  faq: z.array(z.object({ question: label, answer: text })).max(40),
  sections: z
    .array(
      z.object({ id: z.enum(sections), visible: z.boolean(), title: label }),
    )
    .max(sections.length)
    .refine((list) => new Set(list.map((x) => x.id)).size === list.length),
  tools: z
    .array(z.enum(toolKeys))
    .max(toolKeys.length)
    .refine((list) => new Set(list).size === list.length),
  templates: z
    .array(
      z.object({
        name: label,
        segment: label,
        title: label,
        primary: color,
        secondary: color,
      }),
    )
    .min(1)
    .max(30),
  socials: z.array(z.object({ name: label, url: https })).max(10),
  seo: z.object({ title: label, description: text, sharingImage: image }),
  prices: z
    .array(
      z.object({
        name: label,
        amount: z.number().int().nonnegative().max(100000000),
      }),
    )
    .max(30),
  buttons: z.object({ quote: label, hero: label, demo: label }),
});
export type Site = z.infer<typeof pageSchema>;
export const defaults: Site = {
  name: "CS Soluções Digitais",
  headline:
    "Transformamos ideias em soluções digitais que geram oportunidades.",
  intro:
    "Landing Pages profissionais, ferramentas inteligentes, sistemas personalizados e soluções digitais desenvolvidas para destacar seu negócio.",
  slogan: "Tecnologia, criatividade e inovação para impulsionar seu negócio.",
  about:
    "A CS SOLUÇÕES DIGITAIS nasceu com o propósito de transformar necessidades reais em soluções tecnológicas eficientes. Desenvolvemos páginas profissionais, ferramentas digitais, sistemas e automações que ajudam profissionais e empresas a fortalecer sua presença digital, otimizar processos e criar novas oportunidades.",
  whatsapp: "5513991052512",
  appearance: { blue: "#2563eb", cyan: "#00d9ff", logo: "", photo: "" },
  promotion: {
    name: "Landing Page profissional",
    subtitle: "Seu negócio merece uma presença digital profissional.",
    description:
      "Landing Page profissional desenvolvida para apresentar seu negócio, valorizar seus serviços e facilitar o contato com novos clientes.",
    price: 70000,
    active: true,
    starts: "",
    ends: "",
    image: "",
    button: "Quero minha Landing Page",
    benefits: [
      "Design moderno e profissional",
      "Página personalizada",
      "Layout responsivo",
      "Integração com WhatsApp",
      "Apresentação dos serviços",
      "Estrutura focada em conversão",
      "SEO técnico básico",
      "Otimização de desempenho",
    ],
  },
  services: [
    [
      "Landing Pages",
      "Páginas profissionais para divulgar seus serviços, captar contatos e gerar oportunidades.",
      "layout",
    ],
    [
      "Sites profissionais",
      "Sites institucionais, comerciais e portfólios com a identidade do seu negócio.",
      "globe",
    ],
    [
      "Ferramentas digitais",
      "Ferramentas sob medida para simplificar tarefas e aumentar a produtividade.",
      "tools",
    ],
    [
      "Sistemas web",
      "Plataformas e painéis para administrar informações e processos.",
      "layers",
    ],
    [
      "Sistemas SaaS",
      "Produtos web com gestão de contas, planos e assinaturas.",
      "layers",
    ],
    [
      "Sistemas administrativos",
      "Centralize cadastros, rotinas de atendimento e dados da operação.",
      "chart",
    ],
    [
      "Aplicativos web",
      "Aplicações digitais adaptadas às necessidades da sua operação.",
      "mobile",
    ],
    [
      "Automações inteligentes",
      "Menos tarefas repetitivas, mais tempo para o seu negócio.",
      "zap",
    ],
    [
      "Integração de APIs",
      "Conecte sistemas, serviços e dados com fluxos confiáveis.",
      "workflow",
    ],
    [
      "Inteligência artificial",
      "Funcionalidades inteligentes quando fazem sentido para o seu projeto.",
      "brain",
    ],
    [
      "Dashboards e dados",
      "Acompanhe métricas e indicadores em painéis interativos.",
      "chart",
    ],
    [
      "Soluções personalizadas",
      "Desenvolvimento sob medida para a necessidade do seu negócio.",
      "code",
    ],
  ].map(([name, description, icon]) => ({
    name,
    description,
    icon,
    image: "",
    benefits: [
      "Planejamento conforme o objetivo do projeto",
      "Experiência adaptada ao seu público",
    ],
    message: "",
    active: true,
  })),
  projects: [],
  faq: [
    [
      "O que é uma Landing Page?",
      "É uma página construída para um objetivo específico, como captar contatos ou apresentar um serviço.",
    ],
    [
      "Qual a diferença entre Landing Page e site?",
      "Uma Landing Page concentra a atenção em uma ação. Um site pode atender objetivos diferentes e reunir várias páginas.",
    ],
    [
      "Preciso possuir uma empresa para contratar?",
      "Atendemos profissionais autônomos, empreendedores e empresas.",
    ],
    [
      "A página funciona no celular?",
      "Sim. O layout é adaptado para smartphones, tablets e computadores.",
    ],
    [
      "Posso integrar meu WhatsApp?",
      "Sim. A página pode direcionar visitantes para seu número comercial.",
    ],
    [
      "Posso utilizar a página em anúncios?",
      "Sim. A página pode receber visitantes de campanhas, conforme as políticas de cada plataforma.",
    ],
    [
      "Posso personalizar as cores?",
      "Sim. O projeto pode incorporar as cores e a identidade visual do seu negócio.",
    ],
    [
      "Posso contratar outras ferramentas digitais?",
      "Sim. Podemos avaliar ferramentas personalizadas para o seu fluxo de trabalho.",
    ],
    [
      "Como solicito um orçamento?",
      "Conte o objetivo do seu projeto pelo WhatsApp ou pelo formulário de orçamento.",
    ],
    [
      "Como funciona a hospedagem?",
      "A infraestrutura é definida no orçamento conforme o projeto e o volume de acesso esperado.",
    ],
    [
      "É possível desenvolver um sistema personalizado?",
      "Sim. O escopo é definido após entender as operações e requisitos do seu negócio.",
    ],
    [
      "O que está incluído na promoção?",
      "Consulte os itens da oferta vigente nesta página e confirme o escopo pelo WhatsApp.",
    ],
  ].map(([question, answer]) => ({ question, answer })),
  sections: sections.map((id, i) => ({
    id,
    visible: true,
    title: [
      "Sua Landing Page profissional por",
      "Soluções digitais para negócios reais.",
      "Conheça nosso portfólio.",
      "Experimente a tecnologia na prática.",
      "Quem está por trás da CS.",
      "Uma Landing Page para o seu segmento.",
      "Como funciona.",
      "Perguntas frequentes.",
      "Vamos conversar sobre seu projeto?",
    ][i],
  })),
  tools: [...toolKeys],
  templates: [
    [
      "Studio Essencial",
      "Design de sobrancelhas",
      "Realce sua beleza natural",
      "#ad5982",
      "#381b38",
    ],
    [
      "Imóveis em foco",
      "Imobiliárias",
      "Seu próximo endereço começa aqui",
      "#1a738a",
      "#172d49",
    ],
    [
      "Imóveis com propósito",
      "Corretores de imóveis",
      "Encontre o imóvel que combina com você",
      "#007c72",
      "#114439",
    ],
    [
      "Pele & cuidado",
      "Estética",
      "Cuidado pensado para você",
      "#b15d66",
      "#592f49",
    ],
    [
      "Corte & tradição",
      "Barbearias",
      "Estilo em cada detalhe",
      "#ae6c22",
      "#332115",
    ],
    [
      "Em foco",
      "Fotografia",
      "Imagens que contam histórias",
      "#6751c7",
      "#2b1d52",
    ],
    [
      "Serviço em destaque",
      "Serviços profissionais",
      "Soluções para o seu dia a dia",
      "#225cba",
      "#132d64",
    ],
    [
      "Presença empresarial",
      "Empresas",
      "Conheça nossas soluções",
      "#235aca",
      "#17243e",
    ],
    [
      "Salão Aurora",
      "Salões de beleza",
      "Agende um momento para cuidar do seu estilo",
      "#9a4263",
      "#39263d",
    ],
    [
      "Clínica Horizonte",
      "Clínicas de estética",
      "Descubra cuidados estéticos para a sua rotina",
      "#487a6c",
      "#23463d",
    ],
    [
      "Consultório Sorriso",
      "Dentistas",
      "Agende uma avaliação para cuidar do seu sorriso",
      "#13718b",
      "#193a55",
    ],
    [
      "Costa Advocacia",
      "Advogados",
      "Conheça as áreas de atuação do escritório",
      "#81613d",
      "#352a20",
    ],
    [
      "Treino em Movimento",
      "Personal trainers",
      "Encontre um plano de treino para sua rotina",
      "#327448",
      "#172e21",
    ],
    [
      "Mesa da Vila",
      "Restaurantes",
      "Confira o cardápio e reserve sua mesa",
      "#a3492f",
      "#4a251b",
    ],
    [
      "Marina Ribeiro",
      "Profissionais autônomos",
      "Conheça meus serviços e solicite um orçamento",
      "#6655a2",
      "#30264c",
    ],
  ].map(([name, segment, title, primary, secondary]) => ({
    name,
    segment,
    title,
    primary,
    secondary,
  })),
  socials: [],
  prices: [],
  seo: {
    title: "CS Soluções Digitais | Landing Pages e Desenvolvimento Web",
    description:
      "Landing Pages profissionais, sites, ferramentas digitais e sistemas personalizados. Conheça a oferta da CS Soluções Digitais e solicite seu orçamento.",
    sharingImage: "",
  },
  buttons: {
    quote: "Solicitar orçamento",
    hero: "Solicitar orçamento",
    demo: "Experimentar uma demonstração",
  },
};
export const money = (cents: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    cents / 100,
  );
export const wa = (number: string, message: string) =>
  "https://wa.me/" + number + "?text=" + encodeURIComponent(message);
export const greeting =
  "Olá! Conheci a CS SOLUÇÕES DIGITAIS através do site e gostaria de saber mais sobre os serviços.";
export const promotionLive = (p: Site["promotion"], now = Date.now()) =>
  p.active &&
  (!p.starts || Date.parse(p.starts) <= now) &&
  (!p.ends || now < Date.parse(p.ends));
