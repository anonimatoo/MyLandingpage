"use client";
import { type ReactNode, useMemo, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, ArrowUpRight, Plus, Trash2 } from "lucide-react";
import { categories, defaults, toolKeys, type Site } from "@/lib/content";
import { saveContent } from "@/app/admin/actions";

type Value = string | number | boolean | Value[] | { [key: string]: Value };
const labels: Record<string, string> = {
  name: "Nome",
  headline: "Título principal",
  intro: "Subtítulo",
  slogan: "Slogan",
  about: "Apresentação",
  whatsapp: "WhatsApp internacional",
  appearance: "Aparência",
  blue: "Cor principal",
  cyan: "Cor secundária",
  logo: "URL ou caminho do logotipo",
  photo: "URL ou caminho da fotografia",
  promotion: "Promoção",
  subtitle: "Subtítulo",
  description: "Descrição",
  price: "Preço em centavos",
  active: "Ativo",
  starts: "Início em ISO 8601 com fuso",
  ends: "Fim em ISO 8601 com fuso",
  image: "URL ou caminho da imagem",
  button: "Texto do botão",
  benefits: "Benefícios",
  icon: "Identificador de ícone",
  message: "Mensagem de WhatsApp",
  category: "Categoria",
  cover: "URL ou caminho da capa",
  gallery: "Galeria de imagens",
  technologies: "Tecnologias",
  features: "Funcionalidades",
  demo: "Demonstração",
  github: "GitHub",
  published: "Publicado",
  featured: "Destaque",
  example: "Projeto demonstrativo",
  question: "Pergunta",
  answer: "Resposta",
  visible: "Visível",
  title: "Título",
  segment: "Segmento",
  primary: "Cor principal",
  secondary: "Cor secundária",
  sharingImage: "Imagem de compartilhamento",
  amount: "Valor em centavos",
  quote: "Botão de orçamento",
  hero: "Botão principal",
  id: "Identificador",
  url: "URL",
};
const examples: Record<string, Value> = {
  services: { ...defaults.services[0], name: "Novo serviço" },
  projects: {
    name: "Novo projeto",
    description: "Descreva o projeto",
    category: categories[0],
    cover: "",
    gallery: [],
    technologies: [],
    features: [],
    demo: "",
    github: "",
    published: false,
    featured: false,
    example: false,
  },
  faq: { question: "Nova pergunta", answer: "Escreva a resposta" },
  templates: { ...defaults.templates[0], name: "Novo modelo" },
  socials: { name: "Rede social", url: "https://" },
  prices: { name: "Landing Page", amount: 0 },
};
const long = new Set(["intro", "about", "description", "message", "answer"]);
const hues = new Set(["blue", "cyan", "primary", "secondary"]);
const strings = new Set(["benefits", "gallery", "technologies", "features"]);
const tabs: Record<string, (keyof Site)[]> = {
  editor: [
    "name",
    "headline",
    "intro",
    "slogan",
    "about",
    "buttons",
    "sections",
    "faq",
  ],
  servicos: ["services"],
  portfolio: ["projects"],
  promocoes: ["promotion"],
  ferramentas: ["tools", "prices"],
  modelos: ["templates"],
  identidade: ["appearance"],
  configuracoes: ["whatsapp", "socials", "seo"],
};
const lists: Record<string, string> = {
  services: "Serviços",
  projects: "Projetos",
  faq: "Perguntas frequentes",
  sections: "Ordem e visibilidade das seções",
  templates: "Modelos",
  socials: "Redes sociais",
  prices: "Preços do simulador",
  buttons: "Textos de botões",
  seo: "SEO",
};
const display = (name: string) => labels[name] || lists[name] || name;
function field(
  name: string,
  value: Value,
  change: (v: Value) => void,
): ReactNode {
  const label = display(name);
  if (Array.isArray(value)) {
    if (name === "tools")
      return (
        <fieldset className="question">
          <legend>Ferramentas ativas</legend>
          {toolKeys.map((key) => (
            <label key={key} className="check">
              <input
                type="checkbox"
                checked={value.includes(key)}
                onChange={(e) =>
                  change(
                    e.target.checked
                      ? [...value, key]
                      : value.filter((x) => x !== key),
                  )
                }
              />
              {key}
            </label>
          ))}
        </fieldset>
      );
    if (strings.has(name))
      return (
        <label>
          {label} (uma por linha)
          <textarea
            value={value.join("\n")}
            onChange={(e) => change(e.target.value.split("\n"))}
          />
        </label>
      );
    function move(i: number, j: number) {
      const copy = [...(value as Value[])];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      change(copy);
    }
    return (
      <div className="wide admin-settings">
        <b>{label}</b>
        {value.map((item, i) => (
          <article key={i} className="panel">
            <div className="form-grid">
              {typeof item === "object" &&
                !Array.isArray(item) &&
                Object.entries(item).map(([key, val]) => (
                  <div
                    key={key}
                    className={
                      typeof val === "object" || long.has(key)
                        ? "wide"
                        : undefined
                    }
                  >
                    {field(key, val, (v) =>
                      change(
                        value.map((existing, j) =>
                          j === i ? { ...item, [key]: v } : existing,
                        ),
                      ),
                    )}
                  </div>
                ))}
            </div>
            <div className="button-row">
              <button
                type="button"
                className="icon-button"
                aria-label="Mover para cima"
                disabled={i === 0}
                onClick={() => move(i, i - 1)}
              >
                <ArrowUp size={16} />
              </button>
              <button
                type="button"
                className="icon-button"
                aria-label="Mover para baixo"
                disabled={i === value.length - 1}
                onClick={() => move(i, i + 1)}
              >
                <ArrowDown size={16} />
              </button>
              {name !== "sections" && (
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => {
                    if (window.confirm("Remover este item do rascunho?"))
                      change(value.filter((_, j) => i !== j));
                  }}
                >
                  <Trash2 size={15} /> Remover
                </button>
              )}
            </div>
          </article>
        ))}
        {examples[name] && (
          <button
            type="button"
            className="button secondary"
            onClick={() => change([...value, structuredClone(examples[name])])}
          >
            <Plus size={16} /> Adicionar item
          </button>
        )}
      </div>
    );
  }
  if (typeof value === "object")
    return (
      <fieldset className="question wide">
        <legend>{label}</legend>
        <div className="form-grid">
          {Object.entries(value).map(([key, val]) => (
            <div
              key={key}
              className={
                typeof val === "object" || long.has(key) ? "wide" : undefined
              }
            >
              {field(key, val, (v) => change({ ...value, [key]: v }))}
            </div>
          ))}
        </div>
      </fieldset>
    );
  if (typeof value === "boolean")
    return (
      <label className="check">
        <input
          type="checkbox"
          checked={value}
          onChange={(e) => change(e.target.checked)}
        />
        {label}
      </label>
    );
  if (typeof value === "number")
    return (
      <label>
        {label}
        <input
          type="number"
          min={0}
          step={1}
          value={Number.isFinite(value) ? value : ""}
          onChange={(e) => change(e.target.valueAsNumber)}
        />
      </label>
    );
  if (name === "id")
    return (
      <label>
        {label}
        <input value={value} readOnly />
      </label>
    );
  if (long.has(name))
    return (
      <label>
        {label}
        <textarea
          maxLength={2500}
          value={value}
          onChange={(e) => change(e.target.value)}
        />
      </label>
    );
  return (
    <label>
      {label}
      <input
        maxLength={500}
        type={hues.has(name) ? "color" : "text"}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  );
}
function clean(value: Value, key = ""): Value {
  if (Array.isArray(value))
    return value
      .filter(
        (item) => !strings.has(key) || typeof item !== "string" || item.trim(),
      )
      .map((item) => clean(item));
  if (typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, clean(v, k)]),
    );
  return value;
}
export default function Editor({
  initial,
  initialRevision,
  tab,
}: {
  initial: Site;
  initialRevision: number;
  tab: string;
}) {
  const [draft, setDraft] = useState(initial),
    [revision, setRevision] = useState(initialRevision);
  const [status, setStatus] = useState({ text: "", error: false }),
    [pending, start] = useTransition();
  const keys = useMemo(() => tabs[tab] ?? tabs.editor, [tab]);
  return (
    <div className="admin-settings">
      <p className="help">
        Salve um rascunho para conferir as mudanças na prévia. A publicação
        atualiza o conteúdo público.
      </p>
      {tab === "identidade" && (
        <p className="help">
          Cole a URL HTTPS direta da fotografia ou do logotipo. Salve e abra a
          prévia para confirmar o carregamento.
        </p>
      )}
      {tab === "promocoes" && (
        <p className="help">
          Datas opcionais. Exemplo de formato 2026-12-20T18:00:00-03:00. Deixe
          em branco para vigência sem limite nessa ponta.
        </p>
      )}
      {tab === "ferramentas" && (
        <p className="help">
          Use os nomes exatos dos tipos de projeto. Exemplo “Landing Page”.
          Cadastre funcionalidades como itens de preço separados.
        </p>
      )}
      <div className="form-grid">
        {keys.map((key) => (
          <div
            className={
              typeof draft[key] === "object" || long.has(key)
                ? "wide"
                : undefined
            }
            key={key}
          >
            {field(key, draft[key] as Value, (value) =>
              setDraft((prev) => ({ ...prev, [key]: value })),
            )}
          </div>
        ))}
      </div>
      <div className="button-row">
        {[false, true].map((publish) => (
          <button
            type="button"
            key={String(publish)}
            className={"button " + (publish ? "primary" : "secondary")}
            disabled={pending}
            onClick={() => {
              if (publish && !window.confirm("Publicar este conteúdo no site?"))
                return;
              start(async () => {
                try {
                  const result = await saveContent(
                    clean(draft),
                    revision,
                    publish,
                  );
                  if (result.revision) setRevision(result.revision);
                  setStatus({
                    text: result.error || result.message || "",
                    error: Boolean(result.error),
                  });
                } catch {
                  setStatus({
                    text: "Não foi possível salvar. Confira a conexão.",
                    error: true,
                  });
                }
              });
            }}
          >
            {publish ? "Publicar" : "Salvar rascunho"}
          </button>
        ))}
        {revision > 0 && (
          <a
            className="button secondary"
            href="/admin/preview"
            target="_blank"
            rel="noreferrer"
          >
            Abrir prévia <ArrowUpRight size={15} />
          </a>
        )}
      </div>
      {status.text && (
        <p role="status" className="flash" data-error={status.error}>
          {status.text}
        </p>
      )}
    </div>
  );
}
