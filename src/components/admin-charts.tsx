"use client";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
export default function AdminCharts({
  trend,
  sources,
}: {
  trend: { day: string; views: number; whatsapp: number }[];
  sources: { name: string; count: number }[];
}) {
  return (
    <>
      <section className="panel">
        <h3>Visualizações e cliques no WhatsApp por dia</h3>
        <ResponsiveContainer width="100%" height={228}>
          <LineChart data={trend}>
            <CartesianGrid stroke="var(--line)" vertical={false} />
            <XAxis dataKey="day" tickFormatter={(d) => String(d).slice(5)} />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Line
              dataKey="views"
              name="Visualizações"
              stroke="#88a4ff"
              dot={false}
            />
            <Line
              dataKey="whatsapp"
              name="WhatsApp"
              stroke="#38d390"
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </section>
      {sources.length > 0 && (
        <section className="panel">
          <h3>Principais fontes de tráfego</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={sources}>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" name="Visualizações" fill="#517cff" />
            </BarChart>
          </ResponsiveContainer>
        </section>
      )}
    </>
  );
}
