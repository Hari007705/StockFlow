import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { chartColors, useTheme } from '../../context/ThemeContext';

const shortDate = (value) => new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });

export default function StockMovementChart({ data }) {
  const c = chartColors(useTheme().isDark);
  return (
    <div className="chart-box">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={c.grid} />
          <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fontSize: 12, fill: c.tick }} axisLine={false} tickLine={false} minTickGap={12} />
          <YAxis tick={{ fontSize: 12, fill: c.tick }} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip labelFormatter={shortDate} cursor={{ fill: c.cursor }} contentStyle={c.tooltip} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 13 }} />
          <Bar dataKey="stockIn" name="Stock In" fill={c.stockIn} radius={[4, 4, 0, 0]} maxBarSize={28} />
          <Bar dataKey="stockOut" name="Stock Out" fill={c.stockOut} radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
