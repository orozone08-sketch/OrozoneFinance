import {ChangeEvent,useEffect,useState} from "react";
import {FileSpreadsheet,Download,UploadCloud,CheckCircle2,AlertCircle,Trash2} from "lucide-react";
import {api} from "../api";

type DatasetKey="expenses"|"income"|"advances"|"parties"|"ads";
type ImportResult={dataset:string;file:string;imported:number;skipped?:number;replaced_previous_upload?:boolean};
type ImportBatch={id:string;dataset:string;filename:string;imported_count:number;skipped_count:number;created_at:string};
type DatasetInfo={label:string;description:string;required:string[];format:string};
type Features={imap:{enabled:boolean;message:string};attachments:{enabled:boolean;status:string}};

const datasets:Record<DatasetKey,DatasetInfo>={
  expenses:{label:"Expenses",description:"Bills, reimbursements and issue-wise costs.",required:["Date","Particular","Money Paid"],format:"Reads every worksheet, including monthly sheets. Category defaults to Miscellaneous when it is not present."},
  income:{label:"Income",description:"Advertising, sponsorship and other revenue.",required:["Date","Company Name","Invoice Value"],format:"Accepts Date, Company Name, Invoice Value, and optional Received columns. Income type defaults to Other Income."},
  advances:{label:"Advances",description:"Staff advances and reimbursement balances.",required:["person_name","advance_date","amount"],format:"Uses the downloaded template format."},
  parties:{label:"Parties",description:"Advertisers, vendors, employees and consultants.",required:["party_name"],format:"Uses the downloaded template format."},
  ads:{label:"Ad Bookings",description:"Bookings, artwork, invoices and publication status.",required:["booking_date","customer","magazine_issue"],format:"Uses the downloaded template format."}
};

function errorMessage(error:unknown){
  const detail=(error as any)?.response?.data?.detail;
  if(typeof detail==="string") return detail;
  if(detail?.message){
    const rows=(detail.errors||[]).slice(0,5).map((x:any)=>`${x.sheet?`${x.sheet} `:""}Row ${x.row}: ${x.errors.join(", ")}`).join(" | ");
    return rows?`${detail.message} ${rows}`:detail.message;
  }
  return "The workbook could not be imported. Check the file and try again.";
}

export default function ImportData(){
  const [dataset,setDataset]=useState<DatasetKey>("expenses");
  const [file,setFile]=useState<File|null>(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const [result,setResult]=useState<ImportResult|null>(null);
  const [batches,setBatches]=useState<ImportBatch[]>([]);
  const [batchBusy,setBatchBusy]=useState("");
  const [features,setFeatures]=useState<Features|null>(null);
  const [attachment,setAttachment]=useState<File|null>(null);
  const [attachmentBusy,setAttachmentBusy]=useState(false);
  const [attachmentUrl,setAttachmentUrl]=useState("");
  const [attachmentError,setAttachmentError]=useState("");
  useEffect(()=>{api.get<Features>("/features").then(response=>setFeatures(response.data)).catch(()=>{});},[]);
  const selected=datasets[dataset];

  async function loadBatches(key:DatasetKey){
    if(key!=="expenses"&&key!=="income"){setBatches([]);return;}
    try{const response=await api.get<ImportBatch[]>(`/imports/batches/${key}`);setBatches(response.data);}catch{setBatches([]);}
  }
  useEffect(()=>{void loadBatches(dataset);},[dataset]);

  function selectFile(event:ChangeEvent<HTMLInputElement>){
    setFile(event.target.files?.[0]||null);setMessage("");setError("");setResult(null);
  }
  async function downloadTemplate(){
    setError("");
    try{
      const response=await api.get(`/imports/${dataset}/template`,{responseType:"blob"});
      const url=URL.createObjectURL(response.data);const link=document.createElement("a");link.href=url;link.download=`orozone_${dataset}_import_template.xlsx`;link.click();URL.revokeObjectURL(url);
    }catch(error){setError(errorMessage(error));}
  }
  async function submit(){
    if(!file){setError("Choose an Excel workbook first.");return;}
    setBusy(true);setError("");setMessage("");setResult(null);
    try{
      const body=new FormData();body.append("file",file);
      const response=await api.post(`/imports/${dataset}`,body,{headers:{"Content-Type":"multipart/form-data"}});
      setResult(response.data);setMessage(`${response.data.replaced_previous_upload?"Replaced the previous upload with this filename.":"Imported"} ${response.data.imported} ${selected.label.toLowerCase()} record${response.data.imported===1?"":"s"}.${response.data.skipped?` Skipped ${response.data.skipped} summary or incomplete row${response.data.skipped===1?"":"s"}.`:""}`);setFile(null);await loadBatches(dataset);
    }catch(error){setError(errorMessage(error));}
    finally{setBusy(false);}
  }
  async function deleteBatch(batch:ImportBatch){
    if(!window.confirm(`Delete ${batch.imported_count} records imported from “${batch.filename}”? This cannot be undone.`))return;
    setBatchBusy(batch.id);setError("");
    try{const response=await api.delete(`/imports/batches/${dataset}/${batch.id}`);setBatches(current=>current.filter(item=>item.id!==batch.id));setMessage(`Deleted ${response.data.deleted} records from ${batch.filename}.`);}
    catch(error){setError(errorMessage(error));}
    finally{setBatchBusy("");}
  }
  async function uploadAttachment(){
    if(!attachment||!features?.attachments.enabled)return;
    setAttachmentBusy(true);setAttachmentError("");setAttachmentUrl("");
    try{
      const body=new FormData();body.append("file",attachment);
      const response=await api.post<{url:string}>("/attachments",body,{headers:{"Content-Type":"multipart/form-data"}});
      setAttachmentUrl(response.data.url);setAttachment(null);
    }catch(error){setAttachmentError((error as any)?.response?.data?.detail||"The attachment could not be uploaded. Try again.");}
    finally{setAttachmentBusy(false);}
  }

  return <>
    <div className="page-title"><div><h2>Import from Excel</h2><p>Load existing finance records into OROZONE using an Excel workbook.</p></div></div>
    <div className="import-layout">
      <section className="card import-card">
        <div className="import-heading"><div className="import-icon"><FileSpreadsheet size={22}/></div><div><h3>Choose what to import</h3><p>Each dataset has its own template and validation rules.</p></div></div>
        <label>Dataset<select value={dataset} onChange={event=>{setDataset(event.target.value as DatasetKey);setFile(null);setMessage("");setError("");setResult(null);}}>{Object.entries(datasets).map(([key,item])=><option key={key} value={key}>{item.label}</option>)}</select></label>
        <div className="import-dataset-note"><strong>{selected.label}</strong><span>{selected.description}</span></div>
        <div className="required-fields"><span>Expected columns</span><div>{selected.required.map(column=><code key={column}>{column}</code>)}</div><small>{selected.format}</small></div>
        <button type="button" className="secondary" onClick={downloadTemplate}><Download size={17}/> Download Excel template</button>
      </section>
      <section className="card import-card">
        <div className="import-heading"><div className="import-icon"><UploadCloud size={22}/></div><div><h3>Upload workbook</h3><p>Header rows are detected automatically; expense workbooks can contain multiple monthly sheets.</p></div></div>
        <label className="upload-dropzone"><input type="file" accept=".xlsx,.xlsm" onChange={selectFile}/><span>{file?file.name:"Choose an Excel file"}</span><small>{file?`${(file.size/1024).toFixed(1)} KB selected`:`Click to browse or drop a workbook here`}</small></label>
        <button type="button" className="primary import-submit" disabled={busy||!file} onClick={submit}>{busy?"Importing...":"Import records"}</button>
        {message&&<div className="import-alert success"><CheckCircle2 size={18}/>{message}</div>}
        {error&&<div className="import-alert error"><AlertCircle size={18}/><span>{error}</span></div>}
      </section>
    </div>
    <section className="card import-help"><h3>Before you upload</h3><p>Keep one record per row and make sure required dates and amounts are filled in. Title rows, blank rows, and extra worksheet columns are ignored. Invalid rows stop the import; monthly expense subtotal and incomplete rows are skipped and reported after a successful import.</p></section>
    {(dataset==="expenses"||dataset==="income")&&<section className="card table-wrap"><h3>Uploaded workbooks</h3><p>Uploading a workbook again with the same filename replaces its previous imported records. You can also remove a workbook and all records from that upload here.</p><table><thead><tr><th>Workbook</th><th>Imported</th><th>Skipped</th><th>Uploaded</th><th>Action</th></tr></thead><tbody>{batches.map(batch=><tr key={batch.id}><td>{batch.filename}</td><td>{batch.imported_count}</td><td>{batch.skipped_count}</td><td>{new Date(batch.created_at.replace(" ","T")+"Z").toLocaleString()}</td><td><button type="button" className="danger-icon" disabled={batchBusy===batch.id} onClick={()=>deleteBatch(batch)} aria-label={`Delete imported workbook ${batch.filename}`}><Trash2 size={16}/>{batchBusy===batch.id?"Deleting":"Delete workbook records"}</button></td></tr>)}{!batches.length&&<tr><td colSpan={5}>No tracked workbook uploads yet.</td></tr>}</tbody></table></section>}
    {features&&<section className="card import-help"><h3>Additional import options</h3><p><strong>Mailbox import:</strong> {features.imap.message}</p><p><strong>Attachments:</strong> {features.attachments.enabled?"Upload a bill or supporting document, then copy its link into the record's bill reference or remarks.":"Waiting for R2 activation. Excel record imports remain available."}</p><label>Supporting document<input type="file" disabled={!features.attachments.enabled||attachmentBusy} onChange={event=>{setAttachment(event.target.files?.[0]||null);setAttachmentUrl("");setAttachmentError("");}}/></label><button type="button" className="secondary" disabled={!features.attachments.enabled||!attachment||attachmentBusy} onClick={uploadAttachment}>{attachmentBusy?"Uploading...":features.attachments.enabled?"Upload attachment":"Attachments pending R2"}</button>{attachmentUrl&&<p><a href={attachmentUrl} target="_blank" rel="noreferrer">Open uploaded attachment</a><br/><code>{attachmentUrl}</code></p>}{attachmentError&&<div className="import-alert error"><AlertCircle size={18}/><span>{attachmentError}</span></div>}</section>}
  </>;
}
