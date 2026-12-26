import { FormEvent, useState } from "react";
import { CircleMinus, CirclePlus } from "lucide-react";
import { api } from "../api";

const today = () => new Date().toISOString().slice(0, 10);
const incomeCategories = ["Print Advertisement", "Digital Advertisement", "Social Media Promotion", "Sponsored Content", "Event Sponsorship", "Magazine Subscription", "Industry Partnership", "Job Portal Income", "Other Income"];
const expenseCategories = ["Salaries / Freelancers", "Printing", "Office Expense", "Travel & Conveyance", "Marketing", "Editorial", "Design & Creative", "Website & IT", "Professional Fees", "Communication", "Miscellaneous"];
const gstRates = [0, 5, 12, 18, 28];

export default function Transactions() {
  const [income, setIncome] = useState({ date: today(), category: "", customer: "", issue: "", basic: "", gst: "", received: "", status: "Invoice Raised", invoice: "" });
  const [expense, setExpense] = useState({ date: today(), category: "", vendor: "", department: "", basic: "", gst: "", status: "Paid", bill: "" });
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const incomeGst = Number(income.basic || 0) * Number(income.gst || 0) / 100;
  const expenseGst = Number(expense.basic || 0) * Number(expense.gst || 0) / 100;
  async function save(event: FormEvent) {
    event.preventDefault(); setBusy(true); setNotice("");
    const form = event.currentTarget as HTMLFormElement;
    try {
      if (form.dataset.kind === "income") {
        const total = Number(income.basic || 0) + incomeGst;
        await api.post("/income", { invoice_date: income.date, invoice_no: income.invoice, customer: income.customer, income_type: income.category, magazine_issue: income.issue, base_amount: Number(income.basic || 0), gst_amount: incomeGst, invoice_total: total, amount_received: income.status === "Paid" ? total : income.status === "Part Paid" ? Number(income.received || 0) : 0, status: income.status });
        setIncome({ date: today(), category: "", customer: "", issue: "", basic: "", gst: "", received: "", status: "Invoice Raised", invoice: "" });
        setNotice("Income entry saved.");
      } else {
        const total = Number(expense.basic || 0) + expenseGst;
        await api.post("/expenses", { expense_date: expense.date, category: expense.category, vendor: expense.vendor, project_issue: expense.department, base_amount: Number(expense.basic || 0), gst_amount: expenseGst, total_amount: total, status: expense.status, bill_ref: expense.bill, reimbursable: "No", bill_available: expense.bill ? "Yes" : "No" });
        setExpense({ date: today(), category: "", vendor: "", department: "", basic: "", gst: "", status: "Paid", bill: "" });
        setNotice("Expense entry saved.");
      }
    } catch (error: any) { setNotice(error?.response?.data?.detail || "Could not save this entry. Please check the fields and try again."); }
    finally { setBusy(false); }
  }
  return <>
    <div className="page-title"><div><h2>Income &amp; Expense Entry System</h2><p>Record received income and paid expenses with a simple form.</p></div></div>
    {notice && <div className={`entry-notice ${notice.includes("saved") ? "success" : "error"}`} role="status">{notice}</div>}
    <div className="entry-columns">
      <form className="entry-card" data-kind="income" onSubmit={save}>
        <h3><CirclePlus size={17}/> Add Income</h3>
        <label>Transaction date<input required type="date" value={income.date} onChange={e => setIncome({ ...income, date: e.target.value })}/></label>
        <label>Income category<select required value={income.category} onChange={e => setIncome({ ...income, category: e.target.value })}><option value="">Select category</option>{incomeCategories.map(category => <option key={category}>{category}</option>)}</select></label>
        <label>Customer / Advertiser<input required placeholder="Company name" value={income.customer} onChange={e => setIncome({ ...income, customer: e.target.value })}/></label>
        <label>Magazine issue / Campaign<input placeholder="Issue reference" value={income.issue} onChange={e => setIncome({ ...income, issue: e.target.value })}/></label>
        <label>Basic amount (₹)<input required min="0" step="0.01" type="number" placeholder="0.00" value={income.basic} onChange={e => setIncome({ ...income, basic: e.target.value })}/></label>
        <label>GST rate<select value={income.gst} onChange={e => setIncome({ ...income, gst: e.target.value })}><option value="">Select GST</option>{gstRates.map(rate => <option key={rate} value={rate}>{rate}%</option>)}</select></label>
        <label>Payment status<select value={income.status} onChange={e => setIncome({ ...income, status: e.target.value })}><option>Invoice Raised</option><option>Part Paid</option><option>Paid</option></select></label>
        {income.status === "Part Paid" && <label>Amount received (₹)<input required min="0" max={Number(income.basic || 0) + incomeGst} step="0.01" type="number" placeholder="0.00" value={income.received} onChange={e => setIncome({ ...income, received: e.target.value })}/></label>}
        <label>Invoice reference<input placeholder="Invoice number" value={income.invoice} onChange={e => setIncome({ ...income, invoice: e.target.value })}/></label>
        <div className="entry-total"><span>Invoice total</span><strong>₹{(Number(income.basic || 0) + incomeGst).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</strong></div>
        <button className="primary" disabled={busy}>{busy ? "Saving…" : "Save income"}</button>
      </form>
      <form className="entry-card" data-kind="expense" onSubmit={save}>
        <h3 className="expense-heading"><CircleMinus size={17}/> Add Expense</h3>
        <label>Transaction date<input required type="date" value={expense.date} onChange={e => setExpense({ ...expense, date: e.target.value })}/></label>
        <label>Expense category<select required value={expense.category} onChange={e => setExpense({ ...expense, category: e.target.value })}><option value="">Select category</option>{expenseCategories.map(category => <option key={category}>{category}</option>)}</select></label>
        <label>Vendor / Employee<input placeholder="Payee name" value={expense.vendor} onChange={e => setExpense({ ...expense, vendor: e.target.value })}/></label>
        <label>Department / Cost centre<input placeholder="Department" value={expense.department} onChange={e => setExpense({ ...expense, department: e.target.value })}/></label>
        <label>Basic amount (₹)<input required min="0" step="0.01" type="number" placeholder="0.00" value={expense.basic} onChange={e => setExpense({ ...expense, basic: e.target.value })}/></label>
        <label>GST rate<select value={expense.gst} onChange={e => setExpense({ ...expense, gst: e.target.value })}><option value="">Select GST</option>{gstRates.map(rate => <option key={rate} value={rate}>{rate}%</option>)}</select></label>
        <label>Payment status<select value={expense.status} onChange={e => setExpense({ ...expense, status: e.target.value })}><option>Paid</option><option>Submitted</option><option>Approved</option></select></label>
        <label>Bill reference<input placeholder="Bill number" value={expense.bill} onChange={e => setExpense({ ...expense, bill: e.target.value })}/></label>
        <div className="entry-total"><span>Expense total</span><strong>₹{(Number(expense.basic || 0) + expenseGst).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</strong></div>
        <button className="primary" disabled={busy}>{busy ? "Saving…" : "Save expense"}</button>
      </form>
    </div>
  </>;
}
