import type { Metadata } from "next";
import Landing from "@/components/landing";
import { readSite, siteUrl } from "@/lib/site";
import { promotionLive } from "@/lib/content";
export const revalidate = 60;
export async function generateMetadata(): Promise<Metadata> {
  const site = await readSite();
  const canonical = siteUrl();
  const images =
    "https://cssolucoesdigitais.vercel.app/images/og-cs-promocional-v3.jpg";
  return {
    metadataBase: canonical ? new URL(canonical) : undefined,
    title: site.seo.title,
    description: site.seo.description,
    robots: canonical ? undefined : { index: false, follow: false },
    alternates: canonical ? { canonical } : undefined,
    openGraph: {
      title: site.seo.title,
      description: site.seo.description,
      siteName: site.name,
      locale: "pt_BR",
      type: "website",
      url: canonical,
      images: [
        {
          url: images,
          secureUrl: images,
          width: 1200,
          height: 630,
          type: "image/jpeg",
          alt: "CS Soluções Digitais — Landing Page Profissional",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: site.seo.title,
      description: site.seo.description,
      images: [images],
    },
  };
}
export default async function Home() {
  const site = await readSite();
  const business = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: site.name,
    description: site.seo.description,
    url: siteUrl(),
    telephone: "+" + site.whatsapp,
    sameAs: site.socials.map((s) => s.url),
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(business).replace(/</g, "\\u003c"),
        }}
      />
      <Landing site={site} promo={promotionLive(site.promotion)} />
    </>
  );
}
