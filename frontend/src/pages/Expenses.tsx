import {FormEvent,useEffect,useState} from "react";
import {Pencil,Trash2} from "lucide-react";
import {api} from "../api";
import type {Expense} from "../types";

const cats=["Travel & Conveyance","Food & Hospitality","Accommodation","Printing","Editorial","Design & Creative","Digital Marketing","Website & IT","Photography / Video","Exhibition / Event","Gifts","Office Expense","Communication","Salaries / Freelancers","Sales Commission","Professional Fees","Bank Charges","Miscellaneous"];
const blank:Expense={expense_date:new Date().toISOString().slice(0,10),category:cats[0],base_amount:0,gst_amount:0,total_amount:0,reimbursable:"No",bill_available:"No",status:"Submitted"};

export default function Expenses(){
  const [form,setForm]=useState<Expense>(blank),[rows,setRows]=useState<Expense[]>([]),[editingId,setEditingId]=useState<number>();
  const load=()=>api.get<Expense[]>("/expenses").then(r=>setRows(r.data));
  useEffect(()=>{void load()},[]);
  const set=(key:keyof Expense,value:any)=>setForm(current=>({...current,[key]:value}));
  async function submit(event:FormEvent){event.preventDefault();if(editingId)await api.put(`/expenses/${editingId}`,form);else await api.post("/expenses",form);setForm(blank);setEditingId(undefined);await load();}
  function edit(row:Expense){setEditingId(row.id);setForm({...blank,...row});window.scrollTo({top:0,behavior:"smooth"});}
  function cancel(){setForm(blank);setEditingId(undefined);}
  async function remove(id:number|undefined){if(!id||!window.confirm("Delete this expense record? This cannot be undone."))return;await api.delete(`/expenses/${id}`);await load();}
  return <><div className="page-title"><div><h2>Expenses</h2><p>Capture bills, reimbursements and issue-wise costs.</p></div></div>
    <form className="card form-grid" onSubmit={submit}>
      <label>Date<input type="date" value={form.expense_date} onChange={e=>set("expense_date",e.target.value)}/></label><label>Voucher No.<input value={form.voucher_no||""} onChange={e=>set("voucher_no",e.target.value)}/></label><label>Paid By<input value={form.paid_by||""} onChange={e=>set("paid_by",e.target.value)}/></label>
      <label>Category<select value={form.category} onChange={e=>set("category",e.target.value)}>{cats.map(x=><option key={x}>{x}</option>)}</select></label><label>Sub-category<input value={form.sub_category||""} onChange={e=>set("sub_category",e.target.value)}/></label><label>Vendor / Person<input value={form.vendor||""} onChange={e=>set("vendor",e.target.value)}/></label>
      <label className="span-3">Description<input value={form.description||""} onChange={e=>set("description",e.target.value)}/></label><label>Base Amount<input type="number" value={form.base_amount} onChange={e=>set("base_amount",+e.target.value)}/></label><label>GST<input type="number" value={form.gst_amount} onChange={e=>set("gst_amount",+e.target.value)}/></label><label>Total Amount<input required type="number" value={form.total_amount} onChange={e=>set("total_amount",+e.target.value)}/></label>
      <label>Payment Mode<select value={form.payment_mode||""} onChange={e=>set("payment_mode",e.target.value)}><option value="">Select</option><option>Cash</option><option>UPI</option><option>Bank Transfer</option><option>Card</option><option>Cheque</option></select></label><label>Paid From<input value={form.paid_from||""} onChange={e=>set("paid_from",e.target.value)}/></label><label>Reimbursable<select value={form.reimbursable} onChange={e=>set("reimbursable",e.target.value)}><option>No</option><option>Yes</option></select></label>
      <label>Magazine Issue<input value={form.project_issue||""} onChange={e=>set("project_issue",e.target.value)} placeholder="October 2026"/></label><label>Event<input value={form.event_name||""} onChange={e=>set("event_name",e.target.value)}/></label><label>Bill Available<select value={form.bill_available} onChange={e=>set("bill_available",e.target.value)}><option>No</option><option>Yes</option></select></label>
      <label>Bill Reference<input value={form.bill_ref||""} onChange={e=>set("bill_ref",e.target.value)}/></label><label>Status<select value={form.status} onChange={e=>set("status",e.target.value)}>{["Draft","Submitted","Approved","Paid","Rejected","DONE","done"].map(x=><option key={x}>{x}</option>)}</select></label><label>Remarks<input value={form.remarks||""} onChange={e=>set("remarks",e.target.value)}/></label>
      <button className="primary span-3">{editingId?"Save Expense Changes":"Save Expense"}</button>{editingId&&<button type="button" className="secondary span-3" onClick={cancel}>Cancel edit</button>}
    </form>
    <div className="card table-wrap"><h3>Recent Expenses</h3><table><thead><tr><th>Date</th><th>Voucher</th><th>Vendor / Employee</th><th>Category</th><th>Department / Issue</th><th>Description</th><th>Amount</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map(row=><tr key={row.id}><td>{row.expense_date}</td><td>{row.voucher_no||row.bill_ref}</td><td>{row.vendor||row.paid_by}</td><td>{row.category}</td><td>{row.project_issue}</td><td>{row.description}</td><td>₹{row.total_amount.toLocaleString("en-IN")}</td><td>{row.status}</td><td><div className="row-actions"><button type="button" className="secondary" onClick={()=>edit(row)} aria-label="Edit expense"><Pencil size={15}/>Edit</button><button type="button" className="danger-icon" onClick={()=>remove(row.id)} aria-label="Delete expense"><Trash2 size={15}/>Delete</button></div></td></tr>)}</tbody></table></div>
  </>;
}
