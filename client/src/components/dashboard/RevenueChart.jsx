import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { chartColors, useTheme } from '../../context/ThemeContext';
import { formatCurrency } from '../../utils/format';

const formatPeriod = (value, groupBy) =>
  groupBy === 'month'
    ? new Date(`${value}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })
    : new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });

const compact = (v) => (v >= 100000 ? `${(v / 100000).toFixed(1)}L` : v >= 1000 ? `${Math.round(v / 1000)}k` : v);

export default function RevenueChart({ data, groupBy }) {
  const c = chartColors(useTheme().isDark);
  return (
    <div className="chart-box">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
          <defs>
            <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={c.stockOut} stopOpacity={0.35} />
              <stop offset="100%" stopColor={c.stockOut} stopOpacity={0} />
            </linearGradient>
            <linearGradient id="profitFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={c.stockIn} stopOpacity={0.3} />
              <stop offset="100%" stopColor={c.stockIn} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={c.grid} />
          <XAxis
            dataKey="period"
            tickFormatter={(v) => formatPeriod(v, groupBy)}
            tick={{ fontSize: 12, fill: c.tick }}
            axisLine={false}
            tickLine={false}
            minTickGap={16}
          />
          <YAxis tickFormatter={compact} tick={{ fontSize: 12, fill: c.tick }} axisLine={false} tickLine={false} />
          <Tooltip
            labelFormatter={(v) => formatPeriod(v, groupBy)}
            formatter={(value) => formatCurrency(value)}
            contentStyle={c.tooltip}
            cursor={{ stroke: c.grid }}
          />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 13 }} />
          <Area type="monotone" dataKey="revenue" name="Revenue" stroke={c.stockOut} strokeWidth={2} fill="url(#revenueFill)" />
          <Area type="monotone" dataKey="profit" name="Profit" stroke={c.stockIn} strokeWidth={2} fill="url(#profitFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
