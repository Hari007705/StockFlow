import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { formatCurrency } from '../../utils/format';
import { chartColors, useTheme } from '../../context/ThemeContext';

const COLORS = ['#4f46e5', '#059669', '#d97706', '#0284c7', '#db2777', '#7c3aed'];

export default function CategoryChart({ data }) {
  const c = chartColors(useTheme().isDark);
  return (
    <div className="chart-box">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="category" innerRadius="55%" outerRadius="80%" paddingAngle={2} stroke="none">
            {data.map((entry, index) => (
              <Cell key={entry.category} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(value) => formatCurrency(value)} contentStyle={c.tooltip} itemStyle={{ color: c.tooltip.color }} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
