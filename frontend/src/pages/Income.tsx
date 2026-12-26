import {FormEvent,useEffect,useState} from "react";
import {Pencil,Trash2} from "lucide-react";
import {api} from "../api";
import type {Income} from "../types";

const blank:Income={invoice_date:new Date().toISOString().slice(0,10),customer:"",income_type:"Print Advertisement",base_amount:0,gst_amount:0,invoice_total:0,amount_received:0,status:"Invoice Raised"};
const types=["Print Advertisement","Digital Advertisement","Social Media Promotion","Sponsored Content","Event Sponsorship","Magazine Subscription","Industry Partnership","Job Portal Income","Other Income"];

export default function IncomePage(){
  const [form,setForm]=useState<Income>(blank),[rows,setRows]=useState<Income[]>([]),[editingId,setEditingId]=useState<number>();
  const load=()=>api.get<Income[]>("/income").then(r=>setRows(r.data));
  useEffect(()=>{void load()},[]);
  const set=(key:keyof Income,value:any)=>setForm(current=>({...current,[key]:value}));
  async function submit(event:FormEvent){event.preventDefault();if(editingId)await api.put(`/income/${editingId}`,form);else await api.post("/income",form);setForm(blank);setEditingId(undefined);await load();}
  function edit(row:Income){setEditingId(row.id);setForm({...blank,...row});window.scrollTo({top:0,behavior:"smooth"});}
  function cancel(){setForm(blank);setEditingId(undefined);}
  async function remove(id:number|undefined){if(!id||!window.confirm("Delete this income record? This cannot be undone."))return;await api.delete(`/income/${id}`);await load();}
  return <><div className="page-title"><div><h2>Income</h2><p>Advertising, sponsorship and other OROZONE revenue.</p></div></div>
    <form className="card form-grid" onSubmit={submit}>
      <label>Invoice Date<input type="date" value={form.invoice_date} onChange={e=>set("invoice_date",e.target.value)}/></label><label>Invoice No.<input value={form.invoice_no||""} onChange={e=>set("invoice_no",e.target.value)}/></label><label>Customer<input required value={form.customer} onChange={e=>set("customer",e.target.value)}/></label>
      <label>Income Type<select value={form.income_type} onChange={e=>set("income_type",e.target.value)}>{types.map(x=><option key={x}>{x}</option>)}</select></label><label>Ad Type / Package<input value={form.ad_type||""} onChange={e=>set("ad_type",e.target.value)}/></label><label>Magazine Issue<input value={form.magazine_issue||""} onChange={e=>set("magazine_issue",e.target.value)}/></label>
      <label>Sales Person<input value={form.sales_person||""} onChange={e=>set("sales_person",e.target.value)}/></label><label>Base Amount<input type="number" value={form.base_amount} onChange={e=>set("base_amount",+e.target.value)}/></label><label>GST<input type="number" value={form.gst_amount} onChange={e=>set("gst_amount",+e.target.value)}/></label>
      <label>Invoice Total<input required type="number" value={form.invoice_total} onChange={e=>set("invoice_total",+e.target.value)}/></label><label>Amount Received<input type="number" value={form.amount_received} onChange={e=>set("amount_received",+e.target.value)}/></label><label>Due Date<input type="date" value={form.due_date||""} onChange={e=>set("due_date",e.target.value)}/></label>
      <label>Payment Mode<select value={form.payment_mode||""} onChange={e=>set("payment_mode",e.target.value)}><option value="">Select</option><option>Bank Transfer</option><option>UPI</option><option>Cash</option><option>Cheque</option><option>Card</option></select></label><label>Bank<input value={form.bank_name||""} onChange={e=>set("bank_name",e.target.value)}/></label><label>Status<select value={form.status} onChange={e=>set("status",e.target.value)}>{["Quotation","Confirmed","Invoice Raised","Part Paid","Paid","Cancelled"].map(x=><option key={x}>{x}</option>)}</select></label>
      <label className="span-3">Remarks<input value={form.remarks||""} onChange={e=>set("remarks",e.target.value)}/></label><button className="primary span-3">{editingId?"Save Income Changes":"Save Income"}</button>{editingId&&<button type="button" className="secondary span-3" onClick={cancel}>Cancel edit</button>}
    </form>
    <div className="card table-wrap"><h3>Income Entries</h3><table><thead><tr><th>Date</th><th>Invoice</th><th>Customer / Advertiser</th><th>Type</th><th>Magazine issue / Campaign</th><th>Total</th><th>Received</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map(row=><tr key={row.id}><td>{row.invoice_date}</td><td>{row.invoice_no}</td><td>{row.customer}</td><td>{row.income_type}</td><td>{row.magazine_issue}</td><td>₹{row.invoice_total.toLocaleString("en-IN")}</td><td>₹{row.amount_received.toLocaleString("en-IN")}</td><td>{row.status}</td><td><div className="row-actions"><button type="button" className="secondary" onClick={()=>edit(row)} aria-label="Edit income"><Pencil size={15}/>Edit</button><button type="button" className="danger-icon" onClick={()=>remove(row.id)} aria-label="Delete income"><Trash2 size={15}/>Delete</button></div></td></tr>)}</tbody></table></div>
  </>;
}
