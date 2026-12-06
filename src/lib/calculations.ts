export const diagnosisQuestions = [
  [
    "Você possui um site profissional?",
    "Crie uma página com a apresentação do seu negócio.",
  ],
  [
    "Seu negócio possui identidade visual?",
    "Defina cores, tipografia e elementos de marca.",
  ],
  [
    "Você utiliza WhatsApp comercial?",
    "Configure um canal comercial com horários e apresentação.",
  ],
  [
    "Seus serviços estão organizados na internet?",
    "Liste seus serviços com uma descrição e forma de contratação.",
  ],
  [
    "Você realiza anúncios online?",
    "Avalie campanhas quando puder medir os resultados.",
  ],
  [
    "Você acompanha suas métricas?",
    "Defina indicadores como contatos, pedidos de orçamento e origem de tráfego.",
  ],
  [
    "Seus clientes conseguem solicitar orçamentos facilmente?",
    "Inclua um canal de atendimento visível no celular.",
  ],
  [
    "Você possui uma Landing Page?",
    "Crie uma página com uma ação principal clara.",
  ],
] as const;
export function diagnosis(answers: boolean[]) {
  const score = Math.round(
    (100 * answers.filter(Boolean).length) / diagnosisQuestions.length,
  );
  const level =
    score <= 25
      ? "Presença digital inicial"
      : score <= 50
        ? "Presença digital em desenvolvimento"
        : score <= 75
          ? "Presença digital estruturada"
          : "Presença digital avançada";
  return { score, level };
}
export function opportunity(
  visitors: number,
  contact: number,
  close: number,
  value: number,
) {
  const contacts = (visitors * contact) / 100;
  const sales = (contacts * close) / 100;
  return {
    contacts,
    sales,
    monthly: sales * value,
    yearly: sales * value * 12,
  };
}
