import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import type { Expense, Income } from "../types";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Banknote, ChartNoAxesColumnIncreasing, CircleDollarSign, Percent, Receipt, TrendingUp, Wallet } from "lucide-react";

const money = (amount: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
const lakh = (amount: number) => `${amount < 0 ? "−" : ""}₹${(Math.abs(amount) / 100000).toFixed(2)} L`;
const colors = ["#12835d", "#4288c4", "#db9a4c", "#9a83bd", "#c7795c", "#678c9e"];
type Range = "month" | "last-month" | "year" | "all";
const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);

export default function Dashboard() {
  const [income, setIncome] = useState<Income[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [range, setRange] = useState<Range>("all");
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    Promise.all([api.get<Income[]>("/income"), api.get<Expense[]>("/expenses")])
      .then(([i, e]) => { setIncome(i.data); setExpenses(e.data); setLoaded(true); })
      .catch(() => setFailed(true));
  }, []);

  const data = useMemo(() => {
    const now = new Date();
    const from = range === "month" ? startOfMonth(now) : range === "last-month" ? new Date(now.getFullYear(), now.getMonth() - 1, 1) : range === "year" ? new Date(now.getFullYear(), 0, 1) : null;
    const to = range === "last-month" ? startOfMonth(now) : null;
    const inRange = (value?: string) => {
      if (!from) return true;
      const date = value ? new Date(`${value.slice(0, 10)}T00:00:00`) : null;
      return !!date && date >= from && (!to || date < to);
    };
    const ins = income.filter(row => inRange(row.invoice_date));
    const exps = expenses.filter(row => inRange(row.expense_date));
    const revenue = ins.reduce((sum, row) => sum + Number(row.amount_received || 0), 0);
    const expenditure = exps.reduce((sum, row) => sum + Number(row.total_amount || 0), 0);
    const receivable = ins.reduce((sum, row) => sum + Math.max(0, Number(row.invoice_total || 0) - Number(row.amount_received || 0)), 0);
    const payables = exps.filter(row => !["paid", "done"].includes((row.status || "").toLowerCase())).reduce((sum, row) => sum + Number(row.total_amount || 0), 0);
    const bankNet = ins.filter(row => !!row.payment_mode && (row.payment_mode || "").toLowerCase() !== "cash").reduce((sum, row) => sum + Number(row.amount_received || 0), 0) - exps.filter(row => !!row.payment_mode && (row.payment_mode || "").toLowerCase() !== "cash").reduce((sum, row) => sum + Number(row.total_amount || 0), 0);
    const cashNet = ins.filter(row => (row.payment_mode || "").toLowerCase() === "cash").reduce((sum, row) => sum + Number(row.amount_received || 0), 0) - exps.filter(row => (row.payment_mode || "").toLowerCase() === "cash").reduce((sum, row) => sum + Number(row.total_amount || 0), 0);
    const incomeByType = Object.entries(ins.reduce<Record<string, number>>((acc, row) => { const key = row.income_type || "Other income"; acc[key] = (acc[key] || 0) + Number(row.amount_received || 0); return acc; }, {})).map(([type, amount]) => ({ type, amount })).sort((a, b) => b.amount - a.amount);
    const expensesByCategory = Object.entries(exps.reduce<Record<string, number>>((acc, row) => { const key = row.category || "Other expenses"; acc[key] = (acc[key] || 0) + Number(row.total_amount || 0); return acc; }, {})).map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount);
    const monthly = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const monthIncome = income.filter(row => row.invoice_date?.slice(0, 7) === key).reduce((sum, row) => sum + Number(row.amount_received || 0), 0);
      const monthExpense = expenses.filter(row => row.expense_date?.slice(0, 7) === key).reduce((sum, row) => sum + Number(row.total_amount || 0), 0);
      return { month: date.toLocaleString("en-IN", { month: "short" }), income: monthIncome / 100000, expenses: monthExpense / 100000, profit: (monthIncome - monthExpense) / 100000 };
    });
    return { revenue, expenditure, profit: revenue - expenditure, margin: revenue ? ((revenue - expenditure) / revenue) * 100 : 0, receivable, payables, bankNet, cashNet, incomeByType, expensesByCategory, monthly };
  }, [income, expenses, range]);

  if (failed) return <div className="card">Could not load dashboard records. Refresh the page to try again.</div>;
  if (!loaded) return <div className="card">Loading financial overview…</div>;
  const metrics = [
    { label: "Total revenue", value: lakh(data.revenue), icon: TrendingUp, tone: "green" },
    { label: "Total expenditure", value: lakh(data.expenditure), icon: Wallet, tone: "orange" },
    { label: "Net profit before tax", value: lakh(data.profit), icon: ChartNoAxesColumnIncreasing, tone: "green" },
    { label: "Profit margin", value: `${data.margin.toFixed(2)}%`, icon: Percent, tone: "green" },
    { label: "Bank net movement", value: money(data.bankNet), icon: Banknote, tone: "neutral" },
    { label: "Cash net movement", value: money(data.cashNet), icon: CircleDollarSign, tone: "neutral" },
    { label: "Outstanding receivables", value: money(data.receivable), icon: Receipt, tone: "neutral" },
    { label: "Outstanding payables", value: money(data.payables), icon: Receipt, tone: "neutral" },
  ];
  return <>
    <div className="page-title"><div><h2>Financial overview</h2><p>Income shows payments received; invoices still due remain receivables.</p></div><select className="dashboard-range" aria-label="Dashboard date range" value={range} onChange={event => setRange(event.target.value as Range)}><option value="month">This month</option><option value="last-month">Last month</option><option value="year">This year</option><option value="all">All time</option></select></div>
    <div className="overview-metrics">{metrics.map(({ label, value, icon: Icon, tone }) => <article className={`overview-metric ${tone}`} key={label}><div><span>{label}</span><Icon size={17}/></div><strong>{value}</strong></article>)}</div>
    <section className="dashboard-panel"><h3>Revenue vs expenditure</h3>{[{ label: "Revenue", amount: data.revenue, color: "#12835d" }, { label: "Expenditure", amount: data.expenditure, color: "#db9a4c" }, { label: "Profit", amount: data.profit, color: data.profit < 0 ? "#d66a5c" : "#4288c4" }].map(item => <div className="compare-row" key={item.label}><div><span>{item.label}</span><strong>{lakh(item.amount)}</strong></div><div className="compare-track"><i style={{ width: `${Math.max(data.revenue, data.expenditure, Math.abs(data.profit)) ? Math.min(100, Math.abs(item.amount) / Math.max(data.revenue, data.expenditure, Math.abs(data.profit)) * 100) : 0}%`, background: item.color }}/></div></div>)}</section>
    <section className="dashboard-panel"><h3>Income by revenue source</h3>{data.incomeByType.length ? <div className="source-layout"><div className="source-donut"><ResponsiveContainer width="100%" height={190}><PieChart><Pie data={data.incomeByType} dataKey="amount" nameKey="type" innerRadius={53} outerRadius={78} paddingAngle={1}>{data.incomeByType.map((entry, index) => <Cell key={entry.type} fill={colors[index % colors.length]}/>)}</Pie><Tooltip formatter={(value) => money(Number(value))}/></PieChart></ResponsiveContainer><div className="donut-center"><strong>{lakh(data.revenue)}</strong><small>Received</small></div></div><div className="source-list">{data.incomeByType.map((item, index) => <div key={item.type}><i style={{ background: colors[index % colors.length] }}/><span>{item.type}</span><strong>{lakh(item.amount)}</strong></div>)}</div></div> : <p className="empty-note">No received income for this period.</p>}</section>
    <section className="dashboard-panel"><h3>Expenditure breakdown</h3>{data.expensesByCategory.length ? <div className="breakdown-list">{data.expensesByCategory.map(item => <div className="breakdown-row" key={item.category}><div><span>{item.category}</span><strong>{lakh(item.amount)}</strong></div><div className="compare-track"><i style={{ width: `${data.expenditure ? Math.min(100, item.amount / data.expenditure * 100) : 0}%`, background: "#c18e54" }}/></div></div>)}</div> : <p className="empty-note">No expenses for this period.</p>}</section>
    <section className="dashboard-panel monthly-panel"><h3>Monthly business performance</h3><p className="chart-subtitle">Income, expenses and profit · ₹ lakh</p><ResponsiveContainer width="100%" height={310}><BarChart data={data.monthly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}><CartesianGrid strokeDasharray="3 4" vertical={false} stroke="#e9e9e9"/><XAxis dataKey="month" axisLine={false} tickLine={false}/><YAxis axisLine={false} tickLine={false} tickFormatter={value => `₹${value} L`}/><Tooltip formatter={value => `₹${Number(value).toFixed(2)} L`}/><Bar dataKey="income" name="Income" fill="#5595ea" radius={[5,5,0,0]}/><Bar dataKey="expenses" name="Expenses" fill="#68bf7d" radius={[5,5,0,0]}/><Bar dataKey="profit" name="Profit" fill="#f08b56" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></section>
  </>;
}
