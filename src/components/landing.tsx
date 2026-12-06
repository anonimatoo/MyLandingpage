"use client";

import {
  type CSSProperties,
  type FormEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Brain,
  Check,
  ChevronDown,
  CircleHelp,
  CodeXml,
  Globe2,
  Layers3,
  LayoutTemplate,
  Menu,
  MessageCircle,
  Moon,
  ScanLine,
  ShieldCheck,
  Smartphone,
  Sun,
  UserRound,
  Workflow,
  Wrench,
  X,
  Zap,
  QrCode,
  ContactRound,
  ClipboardList,
  Gauge,
  MousePointer2,
  Terminal,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import {
  categories,
  greeting,
  money,
  promotionLive,
  segments,
  wa,
  type Site,
} from "@/lib/content";
import { track, setConsent, getConsent, usePageView } from "@/lib/events";
import dynamic from "next/dynamic";
import Image from "next/image";

const Tools = dynamic(() => import("./tools"), {
  loading: () => <p role="status">Carregando ferramenta…</p>,
});
const serviceIcons = {
  layout: LayoutTemplate,
  globe: Globe2,
  tools: Wrench,
  layers: Layers3,
  mobile: Smartphone,
  zap: Zap,
  workflow: Workflow,
  brain: Brain,
  chart: BarChart3,
  code: CodeXml,
};
const lab = [
  [
    "simulador",
    "Simulador de Landing Pages",
    "Personalize um modelo e veja como seu negócio pode se apresentar na web.",
    LayoutTemplate,
  ],
  [
    "diagnostico",
    "Diagnóstico digital",
    "Descubra o nível de presença digital do seu negócio.",
    Gauge,
  ],
  [
    "calculadora",
    "Calculadora de oportunidades",
    "Simule contatos, vendas e receita a partir das suas estimativas.",
    BarChart3,
  ],
  [
    "whatsapp",
    "Gerador de links WhatsApp",
    "Crie seu link de atendimento e baixe um QR Code.",
    QrCode,
  ],
  [
    "cartao",
    "Cartão digital",
    "Personalize um cartão profissional para compartilhar.",
    ContactRound,
  ],
  [
    "orcamento",
    "Simulador de orçamento",
    "Escolha o tipo de projeto e monte um pedido de orçamento.",
    ClipboardList,
  ],
  [
    "raio-x",
    "CS Raio-X Digital",
    "Consulte indicadores técnicos de um site público.",
    ScanLine,
  ],
] as const;
const nav = [
  ["Início", "inicio"],
  ["Sobre", "sobre"],
  ["Serviços", "servicos"],
  ["Landing Pages", "oferta"],
  ["Portfólio", "portfolio"],
  ["Ferramentas", "ferramentas"],
  ["Como funciona", "processo"],
  ["FAQ", "faq"],
  ["Contato", "contato"],
];
const steps = [
  ["Atendimento", "Você entra em contato pelo WhatsApp."],
  [
    "Entendimento",
    "Conversamos sobre as necessidades e os objetivos do negócio.",
  ],
  ["Planejamento", "Definimos a estrutura da solução."],
  ["Desenvolvimento", "Construímos o projeto conforme o escopo aprovado."],
  ["Validação", "Você analisa o projeto nas condições contratadas."],
  ["Entrega", "Disponibilizamos a solução conforme o acordo comercial."],
];

export function Brand({ site }: { site: Site }) {
  return (
    <a className="brand" href="#inicio">
      {site.appearance.logo ? (
        <span
          className="brand-icon custom-logo"
          style={{
            backgroundImage: `url("${site.appearance.logo.replaceAll('"', "%22")}")`,
          }}
        />
      ) : (
        <span className="brand-icon">
          <CodeXml size={22} />
        </span>
      )}
      <span>
        {site.name === "CS Soluções Digitais" ? (
          <>
            <b>CS</b>
            <small>SOLUÇÕES DIGITAIS</small>
          </>
        ) : (
          <b>{site.name}</b>
        )}
      </span>
    </a>
  );
}
export function Dialog({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const previous = document.activeElement;
    const modal = ref.current;
    modal?.showModal();
    return () => {
      modal?.close();
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            close();
        }
      }}
    >
      <div className="dialog-header">
        <h2>{title}</h2>
        <button className="icon-button" aria-label="Fechar" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Whats({
  site,
  message = greeting,
  context,
  children,
  className = "button primary",
}: {
  site: Site;
  message?: string;
  context: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <a
      className={className}
      aria-label={context === "flutuante" ? "Conversar no WhatsApp" : undefined}
      href={wa(site.whatsapp, message)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => {
        track("whatsapp", context);
      }}
    >
      {children}
    </a>
  );
}
function SectionTitle({
  caption,
  title,
  description,
}: {
  caption: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="section-title">
      <p className="eyebrow">
        <span />
        {caption}
      </p>
      <h2>{title}</h2>
      {description && <p className="section-intro">{description}</p>}
    </div>
  );
}
function Contact({
  site,
  preview,
  message,
}: {
  site: Site;
  preview: boolean;
  message?: string;
}) {
  const [state, setState] = useState("");
  const submission = useRef<{ id: string; fields: string } | null>(null);
  const inFlight = useRef(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (preview || inFlight.current) return;
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const fields = JSON.stringify(data);
    if (submission.current?.fields !== fields)
      submission.current = { id: crypto.randomUUID(), fields };
    inFlight.current = true;
    setState("Enviando…");
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(15_000),
        body: JSON.stringify({ ...data, id: submission.current.id }),
      });
      const result = await response.json();
      setState(result.message);
      if (response.ok) {
        form.reset();
        submission.current = null;
        track("quote", "formulario");
      }
    } catch {
      setState(
        "Falha de conexão. Você pode enviar sua solicitação pelo WhatsApp.",
      );
    } finally {
      inFlight.current = false;
    }
  }
  return (
    <div className="contact-grid">
      <div>
        <p className="section-intro">
          Conte o que seu negócio precisa. Vamos entender seu objetivo e
          planejar os próximos passos.
        </p>
        <Whats site={site} context="contato">
          <MessageCircle size={18} /> Conversar no WhatsApp
        </Whats>
      </div>
      {preview ? (
        <p className="panel">
          O envio do formulário está desativado na prévia de rascunho.
        </p>
      ) : (
        <form className="panel form-grid" method="post" onSubmit={submit}>
          <label>
            Nome
            <input name="name" required maxLength={120} autoComplete="name" />
          </label>
          <label>
            WhatsApp
            <input
              name="phone"
              required
              type="tel"
              maxLength={25}
              autoComplete="tel"
            />
          </label>
          <label className="wide">
            E-mail (opcional)
            <input
              name="email"
              type="email"
              maxLength={160}
              autoComplete="email"
            />
          </label>
          <label className="wide">
            Sobre o projeto
            <textarea
              name="message"
              defaultValue={message}
              required
              minLength={10}
              maxLength={2000}
            />
          </label>
          <label hidden>
            Site
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
          <label className="check wide">
            <input type="checkbox" name="permission" value="yes" required />{" "}
            Autorizo o contato sobre esta solicitação e li a{" "}
            <a href="/privacidade">política de privacidade</a>.
          </label>
          <button
            className="button primary"
            type="submit"
            disabled={state === "Enviando…"}
          >
            Enviar solicitação <ArrowRight size={16} />
          </button>
          <p role="status" className="wide">
            {state}
          </p>
        </form>
      )}
    </div>
  );
}

const subscribeStorage = (listener: () => void) => {
  window.addEventListener("storage", listener);
  window.addEventListener("cs-preference", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("cs-preference", listener);
  };
};
const announcePreference = () =>
  window.dispatchEvent(new Event("cs-preference"));

export default function Landing({
  site,
  promo,
  preview = false,
}: {
  site: Site;
  promo: boolean;
  preview?: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const dark = useSyncExternalStore(
    subscribeStorage,
    () => {
      try {
        return localStorage.getItem("cs-theme") !== "light";
      } catch {
        return document.documentElement.dataset.theme !== "light";
      }
    },
    () => true,
  );
  const consent = useSyncExternalStore(
    subscribeStorage,
    getConsent,
    () => "unknown",
  );
  const [openConsent, setOpenConsent] = useState(false);
  const [menu, setMenu] = useState(false),
    [active, setActive] = useState("inicio");
  const [dialog, setDialog] = useState<{
    title: string;
    content?: ReactNode;
    tool?: Site["tools"][number];
    segment?: string;
  } | null>(null);
  const [promotionVisible, setPromotionVisible] = useState(promo);
  const [filter, setFilter] = useState(""),
    [segmentQuery, setSegmentQuery] = useState(""),
    [allServices, setAllServices] = useState(false);
  useEffect(() => {
    if (!menu) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenu(false);
        document.querySelector<HTMLButtonElement>(".menu-toggle")?.focus();
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menu]);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  usePageView(!preview, consent);
  useEffect(() => {
    const update = () => setPromotionVisible(promotionLive(site.promotion));
    const nextBoundary = [site.promotion.starts, site.promotion.ends]
      .map(Date.parse)
      .filter((time) => time > Date.now())
      .sort((a, b) => a - b)[0];
    const timer = window.setTimeout(update, 0);
    const boundary = Number.isFinite(nextBoundary)
      ? window.setTimeout(
          update,
          Math.min(nextBoundary - Date.now() + 10, 2_000_000_000),
        )
      : undefined;
    const check = window.setInterval(update, 30_000);
    return () => {
      clearTimeout(timer);
      clearTimeout(boundary);
      clearInterval(check);
    };
  }, [site.promotion]);
  useEffect(() => {
    const spy = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) setActive(entry.target.id);
      },
      { rootMargin: "-22% 0px -62% 0px" },
    );
    document
      .querySelectorAll("main section[id]")
      .forEach((el) => spy.observe(el));
    return () => spy.disconnect();
  }, []);
  const has = (id: string) =>
    id === "inicio" ||
    site.sections.some(
      (s) => s.id === id && s.visible && (id !== "oferta" || promotionVisible),
    );
  function choose(value: "yes" | "no") {
    setConsent(value);
    setOpenConsent(false);
    announcePreference();
  }
  function openTool(tool: Site["tools"][number], segment?: string) {
    if (!site.tools.includes(tool)) return;
    track("tool", tool);
    if (tool === "simulador") track("simulator_start", tool);
    setDialog({
      title: lab.find((item) => item[0] === tool)![1],
      tool,
      segment,
    });
  }
  function learn() {
    track("learn", "landing-page");
    setDialog({
      title: "O que é uma Landing Page?",
      content: (
        <div className="dialog-copy">
          <p>
            Uma Landing Page é uma página digital criada com um objetivo
            específico, como apresentar um serviço, divulgar uma oferta, captar
            contatos ou levar pessoas ao WhatsApp.
          </p>
          <h3>Para que serve?</h3>
          <p>
            Apresente serviços, divulgue promoções, facilite agendamentos e
            obtenha solicitações de orçamento. Ela também pode complementar suas
            redes sociais e campanhas de anúncios.
          </p>
          <div className="compare">
            <div>
              <h3>Landing Page</h3>
              <p>Uma página com foco em uma ação específica.</p>
            </div>
            <div>
              <h3>Site institucional</h3>
              <p>Várias páginas para diferentes públicos e objetivos.</p>
            </div>
          </div>
          <div className="flow">
            {[
              "Anúncio ou rede social",
              "Visitante",
              "Landing Page",
              "Interesse",
              "WhatsApp",
              "Oportunidade",
            ].map((item, i) => (
              <motion.span
                key={item}
                initial={false}
                whileHover={reducedMotion ? undefined : { y: -3 }}
              >
                {i > 0 && <ArrowRight size={14} />} {item}
              </motion.span>
            ))}
          </div>
          <h3>Exemplos práticos</h3>
          <ul>
            <li>Sobrancelhas com serviços e acesso ao agendamento.</li>
            <li>Imóveis com detalhes e pedido de visita.</li>
            <li>Prestadores de serviços com apresentação e orçamento.</li>
          </ul>
          <Whats
            site={site}
            context="guia"
            message="Olá! Gostaria de desenvolver uma Landing Page para meu negócio."
          >
            Agora quero minha Landing Page <ArrowRight size={17} />
          </Whats>
        </div>
      ),
    });
  }
  const services = site.services.filter((s) => s.active);
  const published = site.projects.filter((p) => p.published);
  const filtered = published
    .filter((p) => !filter || p.category === filter)
    .sort((a, b) => Number(b.featured) - Number(a.featured));
  const visibleSegments = [
    ...new Set([...segments, ...site.templates.map((t) => t.segment)]),
  ].filter((s) => s.toLowerCase().includes(segmentQuery.toLowerCase().trim()));
  const accent = {
    "--brand-blue": site.appearance.blue,
    "--brand-cyan": site.appearance.cyan,
  } as CSSProperties;
  return (
    <div className="site" style={accent}>
      <a className="skip" href="#inicio">
        Ir para conteúdo
      </a>
      <header className="header">
        <div className="container header-inner">
          <Brand site={site} />
          <nav
            aria-label="Menu principal"
            id="menu-principal"
            className={menu ? "nav open" : "nav"}
          >
            {nav
              .filter(([, id]) => has(id))
              .map(([label, id]) => (
                <a
                  key={id}
                  href={"#" + id}
                  className={active === id ? "active" : ""}
                  onClick={() => {
                    setMenu(false);
                    setActive(id);
                    track("click", "nav-" + id);
                  }}
                >
                  {label}
                </a>
              ))}
          </nav>
          <div className="header-actions">
            <button
              className="icon-button theme"
              aria-label={dark ? "Ativar tema claro" : "Ativar tema escuro"}
              onClick={() => {
                const theme = dark ? "light" : "dark";
                document.documentElement.dataset.theme = theme;
                try {
                  localStorage.setItem("cs-theme", theme);
                } catch {}
                announcePreference();
              }}
            >
              {dark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <Whats
              site={site}
              context="orcamento"
              className="button primary header-cta"
            >
              {site.buttons.quote}
              <ArrowUpRight size={16} />
            </Whats>
            <button
              className="icon-button menu-toggle"
              aria-label={menu ? "Fechar menu" : "Abrir menu"}
              aria-expanded={menu}
              aria-controls="menu-principal"
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>
      {preview && (
        <div className="preview-note">
          <a href="/admin">
            <ArrowLeft size={15} /> Voltar ao painel
          </a>{" "}
          Prévia do rascunho
        </div>
      )}
      <main>
        <section id="inicio" className="hero">
          <div className="container hero-grid">
            <div className="hero-copy">
              <p className="eyebrow hero-label">
                <span /> ESTÚDIO DE DESENVOLVIMENTO DIGITAL
              </p>
              <h1>
                {site.headline ===
                "Transformamos ideias em soluções digitais que geram oportunidades." ? (
                  <>
                    <span>Transformamos</span>
                    <br /> ideias em{" "}
                    <em>
                      soluções
                      <br className="desktop-break" /> digitais
                    </em>{" "}
                    que geram
                    <br className="desktop-break" /> oportunidades.
                  </>
                ) : (
                  site.headline
                )}
              </h1>
              <p className="hero-description">{site.intro}</p>
              {promotionVisible && (
                <p className="hero-price">
                  Landing Page profissional por{" "}
                  <strong>{money(site.promotion.price)}</strong>
                </p>
              )}
              <div className="hero-actions">
                <Whats
                  site={site}
                  context="hero"
                  message="Olá! Quero saber mais sobre a criação de uma Landing Page."
                >
                  {site.buttons.hero}
                  <ArrowRight size={17} />
                </Whats>
                {has("servicos") && (
                  <a href="#servicos" className="button secondary">
                    Conhecer nossos serviços
                  </a>
                )}
              </div>
              <button className="text-button hero-demo" onClick={learn}>
                <CircleHelp size={17} /> O que é uma Landing Page?
              </button>
              {site.tools.includes("simulador") && (
                <button
                  className="text-button hero-demo"
                  onClick={() => openTool("simulador")}
                >
                  <span className="play">
                    <svg
                      width="10"
                      height="10"
                      viewBox="0 0 10 10"
                      aria-hidden="true"
                    >
                      <path d="M3 1.5 8.5 5 3 8.5z" fill="currentColor" />
                    </svg>
                  </span>
                  {site.buttons.demo}
                </button>
              )}
            </div>
            <div
              className="hero-visual"
              aria-label={
                site.appearance.photo
                  ? "Fotografia profissional e demonstração de uma página responsiva"
                  : "Demonstração de uma página adaptada para computador e celular"
              }
              role="img"
            >
              <Image
                src="/images/hero.webp"
                alt=""
                className="device-image"
                width={1100}
                height={825}
                fetchPriority="high"
                loading="eager"
                unoptimized
              />
              {site.appearance.photo && (
                <div
                  className="hero-profile"
                  title="Fotografia profissional"
                  style={{
                    backgroundImage: `url("${site.appearance.photo.replaceAll('"', "%22")}")`,
                  }}
                />
              )}
              <div className="float-card float-code">
                <span>
                  <Terminal size={17} />
                </span>
                <div>
                  <b>Desenvolvimento web</b>
                  <small>Interfaces sob medida</small>
                </div>
              </div>
              <div className="float-card float-responsive">
                <span>
                  <Smartphone size={17} />
                </span>
                <div>
                  <b>100% responsivo</b>
                  <small>Em todas as telas</small>
                </div>
              </div>
            </div>
          </div>
        </section>
        <div className="expertise">
          <div className="container expertise-inner">
            {[
              [CodeXml, "Desenvolvimento sob medida"],
              [Smartphone, "Design responsivo"],
              [MousePointer2, "Foco em conversão"],
              [ShieldCheck, "Segurança e desempenho"],
            ].map(([Icon, label]) => {
              const Glyph = Icon as typeof CodeXml;
              return (
                <div key={String(label)}>
                  <Glyph size={19} />
                  {label as string}
                </div>
              );
            })}
          </div>
        </div>
        {site.sections.map(({ id, visible, title }) => {
          if (!visible) return null;
          switch (id) {
            case "oferta":
              return (
                promotionVisible && (
                  <section key={id} id={id} className="section offer">
                    <div className="container offer-panel">
                      <div className="offer-info">
                        <p className="eyebrow">
                          <Zap size={14} />
                          {site.promotion.name}
                        </p>
                        <h2>
                          {title === "Promoção de fim de ano" ||
                          title === "Sua Landing Page profissional por" ? (
                            <>
                              Sua Landing Page
                              <br /> profissional por{" "}
                            </>
                          ) : (
                            <>{title} </>
                          )}
                          <em>{money(site.promotion.price)}</em>
                        </h2>
                        <p>{site.promotion.description}</p>
                        <div className="offer-actions">
                          <Whats
                            site={site}
                            context="promocao"
                            message={`Olá! Tenho interesse na promoção de Landing Page profissional por ${money(site.promotion.price)} da CS SOLUÇÕES DIGITAIS. Gostaria de receber mais informações.`}
                          >
                            {site.promotion.button}
                            <ArrowUpRight size={17} />
                          </Whats>
                          <button className="text-button" onClick={learn}>
                            <CircleHelp size={17} />O que é uma Landing Page?
                          </button>
                        </div>
                      </div>
                      <div className="offer-benefits">
                        {site.promotion.image && (
                          <div
                            role="img"
                            aria-label="Imagem da promoção"
                            className="content-image"
                            style={{
                              backgroundImage: `url("${site.promotion.image.replaceAll('"', "%22")}")`,
                            }}
                          />
                        )}
                        <h3>{site.promotion.subtitle}</h3>
                        <ul>
                          {site.promotion.benefits.map((b, i) => (
                            <li key={i}>
                              <Check size={15} />
                              {b}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </section>
                )
              );
            case "servicos":
              return (
                <section key={id} id={id} className="section">
                  <div className="container">
                    <SectionTitle
                      caption="O que fazemos"
                      title={title}
                      description="Da primeira página ao sistema que organiza sua operação, desenvolvemos a solução certa para o seu objetivo."
                    />
                    <div className="cards">
                      {services
                        .slice(0, allServices ? undefined : 6)
                        .map((s, i) => {
                          const Icon = Object.hasOwn(serviceIcons, s.icon)
                            ? serviceIcons[s.icon as keyof typeof serviceIcons]
                            : CodeXml;
                          const message =
                            s.message ||
                            `Olá! Gostaria de receber um orçamento para ${s.name}.`;
                          return (
                            <article className="panel service-card" key={i}>
                              <span className="tile-icon">
                                <Icon size={23} />
                              </span>
                              <h3>{s.name}</h3>
                              <p>{s.description}</p>
                              <div className="card-actions">
                                <button
                                  className="text-button"
                                  onClick={() => {
                                    track("service", s.name);
                                    setDialog({
                                      title: s.name,
                                      content: (
                                        <div className="dialog-copy">
                                          {s.image && (
                                            <div
                                              className="content-image"
                                              role="img"
                                              aria-label={s.name}
                                              style={{
                                                backgroundImage: `url("${s.image.replaceAll('"', "%22")}")`,
                                              }}
                                            />
                                          )}
                                          <p>{s.description}</p>
                                          <ul>
                                            {s.benefits.map((b, j) => (
                                              <li key={j}>{b}</li>
                                            ))}
                                          </ul>
                                          <Whats
                                            site={site}
                                            context="orcamento"
                                            message={message}
                                          >
                                            Solicitar orçamento{" "}
                                            <ArrowUpRight size={16} />
                                          </Whats>
                                        </div>
                                      ),
                                    });
                                  }}
                                >
                                  Saiba mais <ArrowRight size={16} />
                                </button>
                                <Whats
                                  site={site}
                                  context="orcamento"
                                  message={message}
                                  className="text-button muted-link"
                                >
                                  Solicitar orçamento
                                </Whats>
                              </div>
                            </article>
                          );
                        })}
                    </div>
                    {services.length > 6 && (
                      <div className="center">
                        <button
                          className="button secondary"
                          onClick={() => setAllServices(!allServices)}
                        >
                          {allServices
                            ? "Mostrar menos"
                            : "Ver todos os serviços"}{" "}
                          <ChevronDown
                            className={allServices ? "rotated" : ""}
                            size={17}
                          />
                        </button>
                      </div>
                    )}
                  </div>
                </section>
              );
            case "portfolio":
              return (
                <section key={id} id={id} className="section section-alt">
                  <div className="container">
                    <SectionTitle caption="Projetos" title={title} />
                    {published.length > 0 && (
                      <div className="chips">
                        {[
                          "",
                          ...new Set([
                            ...categories,
                            ...published.map((p) => p.category),
                          ]),
                        ].map((c) => (
                          <button
                            type="button"
                            aria-pressed={filter === c}
                            className="chip"
                            key={c}
                            onClick={() => setFilter(c)}
                          >
                            {c || "Todos"}
                          </button>
                        ))}
                      </div>
                    )}
                    {filtered.length === 0 && (
                      <div className="panel empty">
                        <Layers3 size={25} />
                        <p>
                          {filter
                            ? "Nenhum projeto nesta categoria."
                            : "O portfólio ainda não tem projetos publicados."}
                        </p>
                        {site.tools.includes("simulador") && (
                          <button
                            className="text-button"
                            onClick={() => openTool("simulador")}
                          >
                            Explorar modelos demonstrativos{" "}
                            <ArrowRight size={16} />
                          </button>
                        )}
                      </div>
                    )}
                    <div className="cards">
                      {filtered.map((p, i) => (
                        <article className="panel project" key={i}>
                          {p.cover && (
                            <div
                              className="content-image"
                              role="img"
                              aria-label={p.name}
                              style={{
                                backgroundImage: `url("${p.cover.replaceAll('"', "%22")}")`,
                              }}
                            />
                          )}
                          <p className="eyebrow">
                            {p.example ? "Projeto demonstrativo · " : ""}
                            {p.category}
                          </p>
                          <h3>{p.name}</h3>
                          <p>{p.description}</p>
                          <button
                            className="text-button"
                            onClick={() => {
                              track("project", p.name);
                              setDialog({
                                title: p.name,
                                content: (
                                  <div className="dialog-copy">
                                    <p>{p.description}</p>
                                    {p.gallery.map((url, j) => (
                                      <div
                                        key={j}
                                        className="content-image"
                                        role="img"
                                        aria-label={`Imagem ${j + 1} de ${p.name}`}
                                        style={{
                                          backgroundImage: `url("${url.replaceAll('"', "%22")}")`,
                                        }}
                                      />
                                    ))}
                                    <p>{p.technologies.join(" · ")}</p>
                                    <ul>
                                      {p.features.map((f, j) => (
                                        <li key={j}>{f}</li>
                                      ))}
                                    </ul>
                                    <div className="button-row">
                                      {p.demo && (
                                        <a
                                          className="button primary"
                                          href={p.demo}
                                          target="_blank"
                                          rel="noreferrer"
                                        >
                                          Demonstração{" "}
                                          <ArrowUpRight size={16} />
                                        </a>
                                      )}
                                      {p.github && (
                                        <a
                                          className="button secondary"
                                          href={p.github}
                                          target="_blank"
                                          rel="noreferrer"
                                        >
                                          GitHub <ArrowUpRight size={16} />
                                        </a>
                                      )}
                                    </div>
                                  </div>
                                ),
                              });
                            }}
                          >
                            Ver projeto <ArrowUpRight size={16} />
                          </button>
                        </article>
                      ))}
                    </div>
                  </div>
                </section>
              );
            case "ferramentas":
              return (
                <section key={id} id={id} className="section">
                  <div className="container">
                    <SectionTitle
                      caption="CS Digital Lab"
                      title={title}
                      description="Experimente nossas ferramentas e descubra o que a tecnologia pode fazer pelo seu negócio."
                    />
                    <div className="cards">
                      {lab
                        .filter(([key]) => site.tools.includes(key))
                        .map(([key, name, desc, Icon]) => (
                          <article
                            className={`panel service-card ${key === "simulador" ? "lab-feature" : ""}`}
                            key={key}
                          >
                            <span className="tile-icon">
                              <Icon size={23} />
                            </span>
                            <h3>{name}</h3>
                            <p>{desc}</p>
                            <button
                              className="text-button"
                              onClick={() => openTool(key)}
                            >
                              Experimentar <ArrowRight size={16} />
                            </button>
                          </article>
                        ))}
                    </div>
                  </div>
                </section>
              );
            case "sobre":
              return (
                <section key={id} id={id} className="section section-alt">
                  <div className="container about-grid">
                    <div
                      className="portrait panel"
                      role="img"
                      aria-label={
                        site.appearance.photo
                          ? "Fotografia profissional"
                          : "Espaço reservado para fotografia profissional"
                      }
                      style={
                        site.appearance.photo
                          ? {
                              backgroundImage: `url("${site.appearance.photo.replaceAll('"', "%22")}")`,
                            }
                          : undefined
                      }
                    >
                      {!site.appearance.photo && (
                        <UserRound size={66} strokeWidth={1} />
                      )}
                    </div>
                    <div>
                      <SectionTitle
                        caption="Sobre a CS"
                        title={title}
                        description={site.about}
                      />
                      <div className="chips">
                        {[
                          "Inovação",
                          "Qualidade",
                          "Segurança",
                          "Criatividade",
                          "Personalização",
                          "Eficiência",
                          "Evolução tecnológica",
                        ].map((item) => (
                          <span className="chip" key={item}>
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>
              );
            case "segmentos":
              return (
                <section key={id} id={id} className="section">
                  <div className="container">
                    <SectionTitle
                      caption="Para quem é"
                      title={title}
                      description="Conheça exemplos de segmentos e personalize uma demonstração para sua atividade."
                    />
                    <label className="segment-search">
                      Buscar segmento
                      <input
                        type="search"
                        value={segmentQuery}
                        onChange={(e) => setSegmentQuery(e.target.value)}
                      />
                    </label>
                    <div className="chips">
                      {visibleSegments.map((s) =>
                        site.tools.includes("simulador") ? (
                          <button
                            className="chip"
                            onClick={() => openTool("simulador", s)}
                            key={s}
                          >
                            {s} <ArrowUpRight size={13} />
                          </button>
                        ) : (
                          <span className="chip" key={s}>
                            {s}
                          </span>
                        ),
                      )}
                    </div>
                    {visibleSegments.length === 0 && (
                      <p>Nenhum segmento encontrado.</p>
                    )}
                  </div>
                </section>
              );
            case "processo":
              return (
                <section key={id} id={id} className="section section-alt">
                  <div className="container">
                    <SectionTitle caption="Da ideia à entrega" title={title} />
                    <div className="cards">
                      {steps.map(([name, desc], i) => (
                        <article key={name} className="panel service-card">
                          <span className="tile-icon">{i + 1}</span>
                          <h3>{name}</h3>
                          <p>{desc}</p>
                        </article>
                      ))}
                    </div>
                  </div>
                </section>
              );
            case "faq":
              return (
                <section key={id} id={id} className="section">
                  <div className="container narrow">
                    <SectionTitle caption="Tire suas dúvidas" title={title} />
                    <div className="faq">
                      {site.faq.map((f, i) => (
                        <details
                          key={i}
                          onToggle={(e) => {
                            if (e.currentTarget.open)
                              track("click", "faq-" + i);
                          }}
                        >
                          <summary>
                            {f.question}
                            <ChevronDown size={18} />
                          </summary>
                          <p>{f.answer}</p>
                        </details>
                      ))}
                    </div>
                  </div>
                </section>
              );
            case "contato":
              return (
                <section key={id} id={id} className="section section-alt">
                  <div className="container">
                    <SectionTitle caption="Contato" title={title} />
                    <Contact site={site} preview={preview} />
                  </div>
                </section>
              );
          }
        })}
      </main>
      <footer>
        <div className="container footer-inner">
          <div>
            <Brand site={site} />
            <p>{site.slogan}</p>
          </div>
          <div className="footer-links">
            <a href="/privacidade">Privacidade</a>
            <button
              className="text-button"
              onClick={() => setOpenConsent(true)}
            >
              Preferências de métricas
            </button>
            {site.socials.map((s) => (
              <a key={s.url} href={s.url} target="_blank" rel="noreferrer">
                {s.name}
                <ArrowUpRight size={14} />
              </a>
            ))}
            <a href="#inicio">
              Voltar ao início <ArrowDown size={14} className="rotated" />
            </a>
          </div>
        </div>
      </footer>
      {!preview && (
        <Whats site={site} context="flutuante" className="floating-whats">
          <MessageCircle size={24} />
        </Whats>
      )}
      {!preview && (consent === "unknown" || openConsent) && (
        <aside className="consent" aria-label="Preferências de privacidade">
          <p>
            <b>Métricas opcionais</b> · Você pode permitir métricas anônimas de
            navegação. <a href="/privacidade">Privacidade</a>
          </p>
          <div>
            <button className="button secondary" onClick={() => choose("no")}>
              Rejeitar
            </button>
            <button className="button primary" onClick={() => choose("yes")}>
              Permitir
            </button>
          </div>
        </aside>
      )}
      {dialog && (
        <Dialog title={dialog.title} close={() => setDialog(null)}>
          {dialog.tool ? (
            <Tools
              key={dialog.tool + dialog.segment}
              tool={dialog.tool}
              site={site}
              segment={dialog.segment}
              onQuote={(message) =>
                setDialog({
                  title: "Enviar solicitação de orçamento",
                  content: (
                    <Contact site={site} preview={preview} message={message} />
                  ),
                })
              }
            />
          ) : (
            dialog.content
          )}
        </Dialog>
      )}
    </div>
  );
}
