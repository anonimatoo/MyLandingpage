"use client";

import {
  type CSSProperties,
  type FormEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Download,
  Maximize,
  Monitor,
  Smartphone,
  Tablet,
} from "lucide-react";
import QRCode from "qrcode";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useForm } from "react-hook-form";
import {
  type Site,
  money,
  phone,
  promotionLive,
  segments,
  wa,
} from "@/lib/content";
import { track } from "@/lib/events";
import { diagnosis, diagnosisQuestions, opportunity } from "@/lib/calculations";
import { Whats } from "./landing";

type Tool = Site["tools"][number];

function save(data: Blob | string, name: string) {
  const href = typeof data === "string" ? data : URL.createObjectURL(data);
  const a = document.createElement("a");
  a.href = href;
  a.download = name;
  a.click();
  if (typeof data !== "string")
    setTimeout(() => URL.revokeObjectURL(href), 1000);
}
function QR({ value, name }: { value: string; name: string }) {
  const enabled = Boolean(value);
  const [image, setImage] = useState({ value: "", url: "" });
  const url = image.value === value ? image.url : "";
  const [error, setError] = useState("");
  useEffect(() => {
    let current = true;
    if (value)
      void QRCode.toDataURL(value, { width: 300, margin: 2 }).then(
        (data) => {
          if (current) {
            setImage({ value, url: data });
            setError("");
          }
        },
        () => {
          if (current) {
            setImage({ value, url: "" });
            setError("Não foi possível gerar o QR Code.");
          }
        },
      );
    return () => {
      current = false;
    };
  }, [value]);
  if (!enabled) return null;
  // QR image is calculated on the device and has no remote source.
  /* eslint-disable @next/next/no-img-element */
  return (
    <div className="qr">
      {url && (
        <img
          src={url}
          alt="QR Code gerado nesta ferramenta"
          width={140}
          height={140}
        />
      )}
      <div className="button-row">
        {url && (
          <button
            className="button secondary"
            onClick={() => save(url, name + ".png")}
          >
            <Download size={15} /> PNG
          </button>
        )}
        <button
          className="button secondary"
          onClick={async () => {
            try {
              save(
                new Blob(
                  [await QRCode.toString(value, { type: "svg", margin: 2 })],
                  { type: "image/svg+xml" },
                ),
                name + ".svg",
              );
            } catch {
              setError("Não foi possível exportar o QR Code.");
            }
          }}
        >
          <Download size={15} /> SVG
        </button>
      </div>
      {error && <p role="status">{error}</p>}
    </div>
  );
  /* eslint-enable @next/next/no-img-element */
}
function Simulator({ site, segment }: { site: Site; segment?: string }) {
  const first =
    site.templates.find((t) => t.segment === segment) || site.templates[0];
  const [step, setStep] = useState(0);
  const [values, setValues] = useState({
    segment: segment || first.segment,
    business: "",
    professional: "",
    description: "",
    services: "",
    slogan: "",
    primary: first.primary,
    secondary: first.secondary,
    theme: "dark",
    font: "sans",
    style: "Editorial",
  });
  const [device, setDevice] = useState("desktop"),
    [complete, setComplete] = useState(false),
    [display, setDisplay] = useState(false);
  const preview = useRef<HTMLDivElement>(null);
  const model =
    site.templates.find((t) => t.segment === values.segment) || first;
  function set(key: keyof typeof values, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
  }
  const message = `Olá! Gostaria de contratar uma Landing Page.\nSegmento: ${values.segment}\nNegócio: ${values.business}\nNome profissional: ${values.professional || "A definir"}\nModelo: ${model.name}\nTema: ${values.theme} · ${values.style} · Tipografia: ${values.font}\nCores: ${values.primary}, ${values.secondary}\nDescrição: ${values.description}\nServiços: ${values.services}\nSlogan: ${values.slogan}`;
  const sizes = [
    ["desktop", "Desktop", Monitor],
    ["tablet", "Tablet", Tablet],
    ["phone", "Smartphone", Smartphone],
  ] as const;
  const labels = ["Segmento", "Informações", "Identidade", "Visualização"];
  return (
    <div className="tool-body">
      <p className="tool-lead">Experimente sua futura Landing Page.</p>
      <div className="chips progress" aria-label="Etapas">
        {labels.map((label, i) => (
          <button
            key={label}
            className="chip"
            type="button"
            aria-current={step === i ? "step" : undefined}
            onClick={() => setStep(i)}
          >
            {i + 1}. {label}
          </button>
        ))}
      </div>
      <form
        className="form-grid"
        onSubmit={(e) => {
          e.preventDefault();
          if (step < 3) setStep(step + 1);
          else {
            setComplete(true);
            track("simulator_complete", "simulador");
          }
        }}
      >
        {step === 0 && (
          <label className="wide">
            Segmento
            <select
              value={values.segment}
              onChange={(e) => {
                const selected = site.templates.find(
                  (t) => t.segment === e.target.value,
                );
                setValues({
                  ...values,
                  segment: e.target.value,
                  primary: selected?.primary || first.primary,
                  secondary: selected?.secondary || first.secondary,
                });
              }}
            >
              {[
                ...new Set([
                  ...segments,
                  ...site.templates.map((t) => t.segment),
                ]),
              ].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        )}
        {step === 1 && (
          <>
            <label>
              Nome do negócio
              <input
                value={values.business}
                onChange={(e) => set("business", e.target.value)}
                maxLength={80}
              />
            </label>
            <label>
              Nome profissional
              <input
                value={values.professional}
                onChange={(e) => set("professional", e.target.value)}
                maxLength={80}
              />
            </label>
            <label className="wide">
              Descrição
              <textarea
                value={values.description}
                onChange={(e) => set("description", e.target.value)}
                maxLength={260}
              />
            </label>
            <label>
              Principais serviços
              <input
                value={values.services}
                onChange={(e) => set("services", e.target.value)}
                placeholder="Separe por vírgulas"
                maxLength={180}
              />
            </label>
            <label>
              Slogan (opcional)
              <input
                value={values.slogan}
                onChange={(e) => set("slogan", e.target.value)}
                maxLength={90}
              />
            </label>
          </>
        )}
        {step === 2 && (
          <>
            <label>
              Cor principal
              <input
                type="color"
                value={values.primary}
                onChange={(e) => set("primary", e.target.value)}
              />
            </label>
            <label>
              Cor secundária
              <input
                type="color"
                value={values.secondary}
                onChange={(e) => set("secondary", e.target.value)}
              />
            </label>
            <label>
              Estilo visual
              <select
                value={values.style}
                onChange={(e) => set("style", e.target.value)}
              >
                <option>Editorial</option>
                <option>Minimalista</option>
                <option>Geométrico</option>
              </select>
            </label>
            <label>
              Tema
              <select
                value={values.theme}
                onChange={(e) => set("theme", e.target.value)}
              >
                <option value="dark">Escuro</option>
                <option value="light">Claro</option>
              </select>
            </label>
            <label>
              Tipografia
              <select
                value={values.font}
                onChange={(e) => set("font", e.target.value)}
              >
                <option value="sans">Sem serifa</option>
                <option value="serif">Serifada</option>
                <option value="mono">Monoespaçada</option>
              </select>
            </label>
          </>
        )}
        <div className="button-row wide">
          {step > 0 && (
            <button
              className="button secondary"
              type="button"
              onClick={() => setStep(step - 1)}
            >
              Voltar
            </button>
          )}
          <button className="button primary" type="submit">
            {step === 3 ? "Gerar demonstração" : "Continuar"}
            <ArrowRight size={16} />
          </button>
        </div>
      </form>
      <div className="simulator-preview">
        <h3>Prévia demonstrativa</h3>
        <div className="chips">
          {sizes.map(([key, label, Icon]) => (
            <button
              key={key}
              aria-pressed={device === key}
              className="chip"
              onClick={() => setDevice(key)}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
          <button
            className="chip"
            onClick={async () => {
              try {
                if (!preview.current?.requestFullscreen) {
                  setDisplay(true);
                  return;
                }
                await preview.current.requestFullscreen();
              } catch {
                setDisplay(!display);
              }
            }}
          >
            <Maximize size={16} /> Tela cheia
          </button>
        </div>
        <div
          ref={preview}
          className={`demo-stage ${device} ${display ? "expanded" : ""}`}
        >
          <div
            className={`dummy ${values.theme} ${values.font} ${values.style.toLowerCase()}`}
            style={
              {
                "--demo-primary": values.primary,
                "--demo-secondary": values.secondary,
              } as CSSProperties
            }
          >
            <div className="dummy-nav">
              <b>{values.business || model.name}</b>
              <a
                href="#demo-services"
                onClick={(e) => {
                  e.preventDefault();
                  preview.current
                    ?.querySelector("#demo-services")
                    ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
                }}
              >
                Serviços
              </a>
            </div>
            <div className="dummy-head">
              <small>{values.segment}</small>
              <h3>{values.slogan || model.title}</h3>
              <p>
                {values.description ||
                  "Este espaço apresenta seu trabalho em uma página personalizada para sua atividade."}
              </p>
              {values.professional && <p>{values.professional}</p>}
            </div>
            <div id="demo-services" className="dummy-services">
              <b>Serviços</b>
              <ul>
                {(values.services
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean).length
                  ? values.services
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean)
                  : ["Serviços do seu negócio"]
                ).map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          </div>
          {display && (
            <button
              className="button secondary"
              onClick={() => setDisplay(false)}
            >
              Sair da tela cheia
            </button>
          )}
        </div>
        {complete && (
          <div className="button-row">
            <button className="button secondary" onClick={() => setStep(0)}>
              Personalizar novamente
            </button>
            <Whats site={site} context="simulador" message={message}>
              Quero contratar este modelo <ArrowUpRight size={16} />
            </Whats>
          </div>
        )}
      </div>
    </div>
  );
}
function Diagnostic({ site }: { site: Site }) {
  const [answers, setAnswers] = useState<Record<number, boolean>>({}),
    [done, setDone] = useState(false);
  const list = diagnosisQuestions.map((_, i) => Boolean(answers[i]));
  const { score, level } = diagnosis(list);
  return (
    <div className="tool-body">
      <p className="tool-lead">Descubra o nível digital do seu negócio</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setDone(true);
          track("diagnosis_complete", "diagnostico");
        }}
      >
        {diagnosisQuestions.map(([question], i) => (
          <fieldset key={question} className="question">
            <legend>{question}</legend>
            {[true, false].map((answer) => (
              <label key={String(answer)} className="check">
                <input
                  required
                  type="radio"
                  name={"answer-" + i}
                  checked={answers[i] === answer}
                  onChange={() => {
                    setAnswers({ ...answers, [i]: answer });
                    setDone(false);
                  }}
                />
                {answer ? "Sim" : "Não"}
              </label>
            ))}
          </fieldset>
        ))}
        <button className="button primary" type="submit">
          Ver diagnóstico
        </button>
      </form>
      {done && (
        <div className="result" aria-live="polite">
          <h3>
            {score}/100 · {level}
          </h3>
          <progress value={score} max={100} />
          <p>
            Diagnóstico orientativo. Cada resposta afirmativa vale 12,5 pontos.
            O resultado é arredondado para o inteiro mais próximo.
          </p>
          <h4>Pontos fortes</h4>
          {list.some(Boolean) ? (
            <ul>
              {diagnosisQuestions.flatMap(([q], i) =>
                list[i] ? [<li key={q}>{q.replace("?", "")}</li>] : [],
              )}
            </ul>
          ) : (
            <p>
              As respostas indicam espaço para estruturar os primeiros canais.
            </p>
          )}
          <h4>Oportunidades de melhoria</h4>
          <ul>
            {diagnosisQuestions.flatMap(([, r], i) =>
              !list[i] ? [<li key={r}>{r}</li>] : [],
            )}
          </ul>
          {list.every(Boolean) && (
            <p>
              Revise periodicamente seus indicadores e fluxos de atendimento.
            </p>
          )}
          <Whats
            site={site}
            context="diagnostico"
            message={`Olá! Completei o diagnóstico digital com ${score} pontos e gostaria de atendimento.`}
          >
            Solicitar atendimento
          </Whats>
        </div>
      )}
    </div>
  );
}
function Calculator() {
  const [values, setValues] = useState([1000, 4, 20, 300]),
    [scenarios, setScenarios] = useState<{ name: string; monthly: number }[]>(
      [],
    );
  const { contacts, sales, monthly, yearly } = opportunity(
    values[0],
    values[1],
    values[2],
    values[3],
  );
  const limits = [100000000, 100, 100, 10000000];
  return (
    <div className="tool-body">
      <p className="tool-lead">
        Quanto potencial comercial seu negócio pode ter na internet?
      </p>
      <div className="form-grid">
        {[
          "Visitantes mensais",
          "Conversão em contatos (%)",
          "Taxa de fechamento (%)",
          "Valor médio da venda (R$)",
        ].map((label, i) => (
          <label key={label}>
            {label}
            <input
              type="number"
              min={0}
              max={limits[i]}
              step={i === 0 ? 1 : 0.01}
              value={values[i]}
              onChange={(e) =>
                setValues(
                  values.map((v, j) =>
                    j === i
                      ? Math.min(
                          limits[i],
                          Math.max(0, Number(e.target.value) || 0),
                        )
                      : v,
                  ),
                )
              }
            />
          </label>
        ))}
      </div>
      <div className="stats">
        {[
          ["Contatos", contacts.toLocaleString("pt-BR")],
          ["Vendas", sales.toLocaleString("pt-BR")],
          ["Receita mensal", money(monthly * 100)],
          ["Receita anual", money(yearly * 100)],
        ].map(([label, value]) => (
          <div key={label}>
            <small>{label}</small>
            <b>{value}</b>
          </div>
        ))}
      </div>
      <div
        className="chart"
        role="img"
        aria-label="Comparação das receitas estimadas por cenário"
      >
        <ResponsiveContainer width="100%" height={190}>
          <BarChart data={[...scenarios, { name: "Atual", monthly }]}>
            <CartesianGrid stroke="var(--line)" vertical={false} />
            <XAxis dataKey="name" />
            <YAxis width={70} />
            <Tooltip formatter={(value) => money(Number(value) * 100)} />
            <Bar
              dataKey="monthly"
              fill="var(--brand-blue)"
              radius={[6, 6, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="button-row">
        <button
          className="button secondary"
          disabled={scenarios.length >= 4}
          onClick={() =>
            setScenarios([
              ...scenarios,
              { name: "Cenário " + (scenarios.length + 1), monthly },
            ])
          }
        >
          Guardar cenário
        </button>
        {scenarios.length > 0 && (
          <button className="text-button" onClick={() => setScenarios([])}>
            Limpar cenários
          </button>
        )}
      </div>
      {scenarios.map((s) => (
        <p key={s.name}>
          {s.name} · {money(s.monthly * 100)} por mês
        </p>
      ))}
      <p className="help">
        Simulação hipotética de receita bruta. Os valores dependem das
        estimativas informadas e não representam garantia de faturamento.
      </p>
    </div>
  );
}
function WhatsGenerator() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{
    country: string;
    area: string;
    number: string;
    message: string;
  }>({ defaultValues: { country: "55" } });
  const [link, setLink] = useState(""),
    [copied, setCopied] = useState("");
  return (
    <div className="tool-body">
      <form
        className="form-grid"
        onSubmit={handleSubmit((data) => {
          const number =
            data.country.trim() +
            data.area.trim() +
            data.number.replace(/[\s.-]/g, "");
          if (!phone.safeParse(number).success) {
            setCopied("Informe um número válido.");
            return;
          }
          setLink(wa(number, data.message));
          setCopied("");
        })}
      >
        <label>
          Código do país
          <input
            inputMode="numeric"
            {...register("country", {
              required: true,
              pattern: /^[1-9]\d{0,2}$/,
            })}
          />
        </label>
        <label>
          DDD
          <input
            inputMode="numeric"
            {...register("area", { required: true, pattern: /^\d{1,4}$/ })}
          />
        </label>
        <label className="wide">
          Número de telefone
          <input
            type="tel"
            {...register("number", {
              required: true,
              pattern: /^\d[\d .-]{5,15}$/,
            })}
          />
        </label>
        <label className="wide">
          Mensagem personalizada
          <textarea maxLength={400} {...register("message")} />
        </label>
        <button className="button primary" type="submit">
          Gerar link
        </button>
        {Object.keys(errors).length > 0 && (
          <p role="alert">Revise os campos de telefone.</p>
        )}
      </form>
      {link && (
        <div className="result">
          <label>
            Link gerado
            <input readOnly value={link} onFocus={(e) => e.target.select()} />
          </label>
          <div className="button-row">
            <button
              className="button secondary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link);
                  setCopied("Link copiado.");
                } catch {
                  setCopied("Selecione o link e copie pelo navegador.");
                }
              }}
            >
              Copiar link
            </button>
            <a
              className="button secondary"
              href={link}
              target="_blank"
              rel="noreferrer"
            >
              Testar link <ArrowUpRight size={16} />
            </a>
          </div>
          <QR value={link} name="whatsapp-qr" />
        </div>
      )}
      <p role="status">{copied}</p>
    </div>
  );
}
function DigitalCard({ site }: { site: Site }) {
  const [details, setDetails] = useState({
    name: "",
    company: "",
    role: "",
    phone: "",
    email: "",
    social: "",
    color: "#235dd9",
    slogan: "",
  });
  const fields = [
    ["name", "Nome profissional", "text"],
    ["company", "Empresa", "text"],
    ["role", "Profissão", "text"],
    ["phone", "Telefone", "tel"],
    ["email", "E-mail (opcional)", "email"],
    ["social", "Rede social (opcional)", "text"],
    ["color", "Cor principal", "color"],
    ["slogan", "Slogan", "text"],
  ] as const;
  const normalized = details.phone.replace(/\D/g, "");
  const safe = (value: string) =>
    value.replace(/[\r\n]/g, " ").replace(/[\\;,]/g, "\\$&");
  const contact =
    details.name.trim() && phone.safeParse(normalized).success
      ? [
          "BEGIN:VCARD",
          "VERSION:3.0",
          "FN:" + safe(details.name),
          "N:" + safe(details.name) + ";;;;",
          "ORG:" + safe(details.company),
          "TITLE:" + safe(details.role),
          "TEL;TYPE=CELL:+" + normalized,
          ...(details.email.includes("@")
            ? ["EMAIL:" + safe(details.email)]
            : []),
          "END:VCARD",
        ].join("\r\n")
      : "";
  function image() {
    const canvas = document.createElement("canvas");
    canvas.width = 1000;
    canvas.height = 600;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#101728";
    ctx.fillRect(0, 0, 1000, 600);
    ctx.fillStyle = details.color;
    ctx.fillRect(0, 0, 1000, 16);
    ctx.fillStyle = "#fff";
    [
      details.name || "Seu nome",
      [details.role, details.company].filter(Boolean).join(" · "),
      details.slogan,
      details.phone,
      details.email,
      details.social,
    ].forEach((line, i) => {
      ctx.font = i === 0 ? "bold 56px sans-serif" : "30px sans-serif";
      ctx.fillText(line, 60, 110 + i * 76, 880);
    });
    save(canvas.toDataURL("image/png"), "cartao-digital.png");
  }
  return (
    <div className="tool-body">
      <div className="form-grid">
        {fields.map(([key, label, type]) => (
          <label key={key}>
            {label}
            <input
              type={type}
              maxLength={100}
              value={details[key]}
              onChange={(e) =>
                setDetails({ ...details, [key]: e.target.value })
              }
            />
          </label>
        ))}
      </div>
      <div className="digital-card" style={{ borderColor: details.color }}>
        <h3>{details.name || "Seu nome"}</h3>
        <p>{[details.role, details.company].filter(Boolean).join(" · ")}</p>
        <p>{details.slogan}</p>
        <p>
          {[details.phone, details.email, details.social]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      <div className="button-row">
        <button
          className="button secondary"
          disabled={!details.name.trim()}
          onClick={image}
        >
          <Download size={16} /> Exportar cartão PNG
        </button>
        <Whats
          site={site}
          context="cartao"
          message="Olá! Gostaria de solicitar uma versão personalizada do cartão digital."
        >
          Quero uma versão profissional
        </Whats>
      </div>
      {!contact && (
        <p className="help">
          Preencha nome e telefone com código do país para gerar um QR Code de
          contato.
        </p>
      )}
      <QR value={contact} name="cartao-qr" />
    </div>
  );
}
function Budget({
  site,
  onQuote,
}: {
  site: Site;
  onQuote: (message: string) => void;
}) {
  const types = [
    "Landing Page",
    "Site institucional",
    "Sistema web",
    "Ferramenta personalizada",
    "Automação",
    "Integração de API",
    "Aplicativo",
    "Outros serviços",
  ];
  const features = [
    "Formulário de contato",
    "Integração com WhatsApp",
    "Analytics",
    "Painel de conteúdo",
    "Catálogo",
  ];
  const [type, setType] = useState(types[0]),
    [options, setOptions] = useState<string[]>([]),
    [summary, setSummary] = useState("");
  const selected = [type, ...options];
  const prices = selected.map(
    (item) =>
      site.prices.find((p) => p.name === item)?.amount ??
      (item === "Landing Page" && promotionLive(site.promotion)
        ? site.promotion.price
        : undefined),
  );
  const available = prices.every((p) => p !== undefined);
  const total = prices.reduce<number>((acc, n) => acc + (n ?? 0), 0);
  function generate(e: FormEvent) {
    e.preventDefault();
    track("budget_summary", "orcamento");
    setSummary(
      `Olá! Gostaria de solicitar um orçamento.\nTipo: ${type}\nFuncionalidades: ${options.join(", ") || "A definir"}\n${available ? "Estimativa: " + money(total) : "Este projeto necessita de uma análise personalizada."}`,
    );
  }
  return (
    <div className="tool-body">
      <p className="tool-lead">Monte seu projeto digital</p>
      <form onSubmit={generate}>
        <label>
          Tipo de projeto
          <select
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              setSummary("");
            }}
          >
            {types.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <fieldset className="question">
          <legend>Funcionalidades adicionais</legend>
          {[
            ...new Set([
              ...features,
              ...site.prices
                .map((p) => p.name)
                .filter((name) => !types.includes(name)),
            ]),
          ].map((item) => (
            <label className="check" key={item}>
              <input
                type="checkbox"
                checked={options.includes(item)}
                onChange={(e) => {
                  setOptions(
                    e.target.checked
                      ? [...options, item]
                      : options.filter((o) => o !== item),
                  );
                  setSummary("");
                }}
              />
              {item}
            </label>
          ))}
        </fieldset>
        <p>
          {available
            ? "Estimativa preliminar · " + money(total)
            : "Este projeto necessita de uma análise personalizada."}
        </p>
        <button className="button primary" type="submit">
          Gerar resumo
        </button>
      </form>
      {summary && (
        <div className="result">
          <pre>{summary}</pre>
          <Whats site={site} context="orcamento" message={summary}>
            Enviar resumo pelo WhatsApp
          </Whats>
          <button className="button secondary" onClick={() => onQuote(summary)}>
            Enviar pelo formulário
          </button>
        </div>
      )}
    </div>
  );
}
type Scan = {
  scores: Record<string, number | null>;
  https: boolean | null;
  mobile: number | null;
  metrics: { title: string; value: string }[];
  recommendations: string[];
};
function PageSpeed({ site }: { site: Site }) {
  const [error, setError] = useState(""),
    [result, setResult] = useState<Scan | null>(null),
    [busy, setBusy] = useState(false);
  const names: Record<string, string> = {
    performance: "Desempenho",
    accessibility: "Acessibilidade",
    "best-practices": "Boas práticas",
    seo: "SEO",
  };
  async function run(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setResult(null);
    const values = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const r = await fetch("/api/pagespeed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
        signal: AbortSignal.timeout(36_000),
      });
      const result = await r.json();
      if (r.ok) setResult(result);
      else setError(result.message);
    } catch {
      setError("A análise não terminou. Tente novamente em alguns instantes.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="tool-body">
      <p>
        Consulte indicadores do Google PageSpeed Insights. O endereço informado
        será enviado ao Google para esta análise.
      </p>
      <form className="form-grid" onSubmit={run}>
        <label>
          Endereço público
          <input
            name="url"
            type="url"
            maxLength={500}
            placeholder="https://exemplo.com.br"
            required
          />
        </label>
        <label>
          Dispositivo
          <select name="strategy">
            <option value="mobile">Smartphone</option>
            <option value="desktop">Computador</option>
          </select>
        </label>
        <button className="button primary" disabled={busy} type="submit">
          {busy ? "Analisando…" : "Analisar site"}
        </button>
      </form>
      <p role="status">
        {busy ? "A análise pode levar alguns segundos." : error}
      </p>
      {result && (
        <div className="result">
          <h3>Resultado da análise</h3>
          <div className="stats">
            {Object.entries(result.scores).map(([key, value]) => (
              <div key={key}>
                <small>{names[key] || key}</small>
                <b>{value === null ? "Sem dados" : value + "/100"}</b>
              </div>
            ))}
          </div>
          <p>
            HTTPS ·{" "}
            {result.https === null
              ? "sem dados"
              : result.https
                ? "detectado"
                : "não detectado"}
          </p>
          <p>
            Configuração de viewport ·{" "}
            {result.mobile === null
              ? "sem dados"
              : result.mobile === 1
                ? "adequada"
                : "revisar"}
          </p>
          <ul>
            {result.metrics.map((m) => (
              <li key={m.title}>
                {m.title} · {m.value}
              </li>
            ))}
          </ul>
          {result.recommendations.length > 0 && (
            <>
              <h4>Oportunidades de melhoria</h4>
              <ul>
                {result.recommendations.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
      <Whats
        site={site}
        context="raio-x"
        message="Olá! Gostaria de melhorar meu site e entender as possibilidades."
      >
        Quero melhorar meu site
      </Whats>
    </div>
  );
}
export default function Tools({
  tool,
  site,
  segment,
  onQuote,
}: {
  tool: Tool;
  site: Site;
  segment?: string;
  onQuote: (message: string) => void;
}) {
  const views: Record<Tool, ReactNode> = {
    simulador: <Simulator site={site} segment={segment} />,
    diagnostico: <Diagnostic site={site} />,
    calculadora: <Calculator />,
    whatsapp: <WhatsGenerator />,
    cartao: <DigitalCard site={site} />,
    orcamento: <Budget site={site} onQuote={onQuote} />,
    "raio-x": <PageSpeed site={site} />,
  };
  return views[tool];
}
