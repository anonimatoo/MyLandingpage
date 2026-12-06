import { PageView } from "@/components/page-view";
import Link from "next/link";
import { readSite, siteUrl } from "@/lib/site";
import { wa } from "@/lib/content";
export function generateMetadata() {
  const root = siteUrl();
  return {
    title: "Política de privacidade | CS Soluções Digitais",
    alternates: root ? { canonical: root + "/privacidade" } : undefined,
    robots: root ? undefined : { index: false, follow: false },
  };
}
export default async function Privacy() {
  const site = await readSite();
  return (
    <main className="policy">
      <PageView />
      <Link href="/">← Voltar ao site</Link>
      <h1>Política de privacidade</h1>
      <p>A {site.name} controla os dados coletados nesta plataforma.</p>
      <h2>Métricas opcionais</h2>
      <p>
        Com seu consentimento, registramos interações, páginas, categoria de
        tela, domínio de referência e parâmetros UTM selecionados.
        Identificadores aleatórios estimam sessões e visitantes. Usamos essas
        informações para avaliar e melhorar a experiência. Você pode alterar sua
        escolha no rodapé. Os eventos têm janela prevista de 90 dias. As
        preferências ficam no navegador.
      </p>
      <h2>Pedidos de orçamento</h2>
      <p>
        Usamos nome, telefone, e-mail opcional e detalhes voluntariamente
        informados para responder à solicitação e acompanhar o atendimento.
        Retemos esses dados durante o atendimento e pelo prazo necessário para
        obrigações legais ou contratuais. O painel permite a exclusão quando
        aplicável.
      </p>
      <h2>Ferramentas e serviços externos</h2>
      <p>
        As ferramentas de cartão digital, QR Code, simulador e calculadora
        processam os dados no navegador. Ao enviar um resumo pelo WhatsApp, você
        abre o serviço da Meta. Quando o Raio-X está habilitado, o endereço
        informado é enviado ao Google PageSpeed Insights. O site utiliza
        infraestrutura Vercel e banco Neon quando configurados. Administradores
        usam OAuth do GitHub.
      </p>
      <h2>Segurança e direitos</h2>
      <p>
        Limitamos abusos com contadores temporários associados a identificadores
        derivados de rede. Você pode solicitar acesso, correção ou exclusão de
        dados, revogar o consentimento e exercer os demais direitos previstos
        pela LGPD.
      </p>
      <p>
        <a
          href={wa(
            site.whatsapp,
            "Olá! Gostaria de falar sobre minha privacidade e meus dados pessoais.",
          )}
        >
          Contato para assuntos de privacidade pelo WhatsApp
        </a>
      </p>
    </main>
  );
}
