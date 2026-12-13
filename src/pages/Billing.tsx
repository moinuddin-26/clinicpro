import { useMemo, useState } from "react";
import {
  Download,
  IndianRupee,
  Plus,
  Printer,
  Receipt,
  Search,
  Trash2,
  Pencil,
  X,
  CheckCircle2,
} from "lucide-react";
import { EmptyState, PageHeader, SectionCard, StatusBadge } from "../components/ui";
import { Modal } from "../components/Modal";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useToast } from "../components/Toast";
import { useClinic } from "../store/clinic-store";
import type { Invoice, InvoiceItem } from "../lib/types";
import { formatDate, invoiceTotal, money, todayISO } from "../lib/utils";

const emptyItem: InvoiceItem = { description: "", qty: 1, unitPrice: 0 };

function InvoiceEditor({
  open,
  onClose,
  invoice,
}: {
  open: boolean;
  onClose: () => void;
  invoice: Invoice | null;
}) {
  const { patients, doctors, addInvoice, updateInvoice } = useClinic();
  const toast = useToast();
  const [form, setForm] = useState(() => ({
    patientId: invoice?.patientId ?? "",
    doctorId: invoice?.doctorId ?? "",
    date: invoice?.date ?? todayISO(),
    items: invoice ? invoice.items.map((i) => ({ ...i })) : [{ ...emptyItem }],
    taxPercent: invoice?.taxPercent ?? 5,
    status: (invoice?.status ?? "pending") as Invoice["status"],
    method: (invoice?.method ?? "") as Invoice["method"],
    notes: invoice?.notes ?? "",
  }));

  const totals = invoiceTotal(form);

  const setItem = (idx: number, patch: Partial<InvoiceItem>) =>
    setForm((f) => ({
      ...f,
      items: f.items.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
    }));

  const submit = () => {
    if (!form.patientId) return toast("Select a patient", "error");
    if (!form.doctorId) return toast("Select a doctor", "error");
    const items = form.items.filter((i) => i.description.trim() && i.qty > 0);
    if (items.length === 0) return toast("Add at least one line item", "error");
    const payload = {
      ...form,
      items: items.map((i) => ({ ...i, description: i.description.trim() })),
      method: (form.status === "paid" ? form.method || "Cash" : "") as Invoice["method"],
      notes: form.notes.trim(),
    };
    if (invoice) {
      updateInvoice({ ...invoice, ...payload });
      toast("Invoice updated");
    } else {
      addInvoice(payload);
      toast("Invoice created");
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={invoice ? `Edit ${invoice.number}` : "New invoice"}
      description="Add consultation, tests or medicines and set the payment status."
      footer={
        <>
          <span className="mr-auto text-sm text-ink-500">
            Total <strong className="text-ink-900">{money(totals.total)}</strong>
          </span>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn-primary" onClick={submit}>
            {invoice ? "Save invoice" : "Create invoice"}
          </button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="i-patient">Patient *</label>
          <select
            id="i-patient"
            className="field"
            value={form.patientId}
            onChange={(e) => setForm((f) => ({ ...f, patientId: e.target.value }))}
          >
            <option value="">Select patient…</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="i-doctor">Doctor *</label>
          <select
            id="i-doctor"
            className="field"
            value={form.doctorId}
            onChange={(e) => {
              const doctor = doctors.find((d) => d.id === e.target.value);
              setForm((f) => {
                const items =
                  doctor && f.items.length === 1 && !f.items[0].description
                    ? [
                        {
                          description: `Consultation — ${doctor.specialty}`,
                          qty: 1,
                          unitPrice: doctor.fee,
                        },
                      ]
                    : f.items;
                return { ...f, doctorId: e.target.value, items };
              });
            }}
          >
            <option value="">Select doctor…</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} — {d.specialty}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="i-date">Date</label>
          <input
            id="i-date"
            type="date"
            className="field"
            value={form.date}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
          />
        </div>
        <div>
          <label className="label" htmlFor="i-tax">Tax (%)</label>
          <input
            id="i-tax"
            type="number"
            min={0}
            max={30}
            className="field"
            value={form.taxPercent}
            onChange={(e) => setForm((f) => ({ ...f, taxPercent: Number(e.target.value) || 0 }))}
          />
        </div>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between">
          <span className="label !mb-0">Line items</span>
          <button
            type="button"
            className="btn-ghost !px-2 !py-1 text-xs"
            onClick={() => setForm((f) => ({ ...f, items: [...f.items, { ...emptyItem }] }))}
          >
            <Plus size={14} /> Add item
          </button>
        </div>
        <div className="space-y-2">
          {form.items.map((item, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                className="field flex-1"
                placeholder="Description (e.g. Consultation, CBC test)"
                value={item.description}
                onChange={(e) => setItem(idx, { description: e.target.value })}
                aria-label={`Item ${idx + 1} description`}
              />
              <input
                type="number"
                min={1}
                className="field w-16 text-center"
                value={item.qty}
                onChange={(e) => setItem(idx, { qty: Math.max(1, Number(e.target.value) || 1) })}
                aria-label={`Item ${idx + 1} quantity`}
              />
              <input
                type="number"
                min={0}
                className="field w-24 text-right"
                value={item.unitPrice}
                onChange={(e) => setItem(idx, { unitPrice: Math.max(0, Number(e.target.value) || 0) })}
                aria-label={`Item ${idx + 1} unit price`}
              />
              <button
                type="button"
                className="rounded-lg p-2 text-ink-400 hover:bg-[#fdeaea] hover:text-[#c2382f] disabled:opacity-30"
                onClick={() =>
                  setForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }))
                }
                disabled={form.items.length === 1}
                aria-label="Remove item"
              >
                <X size={15} />
              </button>
            </div>
          ))}
        </div>
        <div className="mt-3 ml-auto w-full max-w-xs space-y-1 rounded-xl bg-ink-50 p-3 text-sm">
          <div className="flex justify-between text-ink-600">
            <span>Subtotal</span>
            <span>{money(totals.subtotal)}</span>
          </div>
          <div className="flex justify-between text-ink-600">
            <span>Tax ({form.taxPercent}%)</span>
            <span>{money(totals.tax)}</span>
          </div>
          <div className="flex justify-between border-t border-ink-200 pt-1 font-semibold text-ink-900">
            <span>Total</span>
            <span>{money(totals.total)}</span>
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="i-status">Payment status</label>
          <select
            id="i-status"
            className="field"
            value={form.status}
            onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as Invoice["status"] }))}
          >
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="i-method">Payment method</label>
          <select
            id="i-method"
            className="field"
            value={form.method}
            onChange={(e) => setForm((f) => ({ ...f, method: e.target.value as Invoice["method"] }))}
            disabled={form.status !== "paid"}
          >
            <option value="">—</option>
            <option>Cash</option>
            <option>Card</option>
            <option>UPI</option>
            <option>Insurance</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="i-notes">Notes</label>
          <input
            id="i-notes"
            className="field"
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            placeholder="Optional note on the invoice"
          />
        </div>
      </div>
    </Modal>
  );
}

function InvoicePrint({ invoice, onClose }: { invoice: Invoice; onClose: () => void }) {
  const { patientById, doctorById } = useClinic();
  const patient = patientById(invoice.patientId);
  const doctor = doctorById(invoice.doctorId);
  const totals = invoiceTotal(invoice);

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Invoice preview"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Close
          </button>
          <button type="button" className="btn-primary" onClick={() => window.print()}>
            <Printer size={16} /> Print / Save PDF
          </button>
        </>
      }
    >
      <div className="print-area rounded-xl border border-ink-200 bg-white p-6">
        <div className="flex items-start justify-between border-b border-ink-200 pb-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-ink-900">ClinicPro</h2>
            <p className="text-xs text-ink-500">
              12 MG Road, Bengaluru 560001 · +91 80 4000 1200
              <br />
              GSTIN 29ABCDE1234F1Z5 · care@clinicpro.in
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Invoice</p>
            <p className="text-sm font-semibold text-ink-900">{invoice.number}</p>
            <p className="text-xs text-ink-500">{formatDate(invoice.date)}</p>
            <div className="mt-1 flex justify-end">
              <StatusBadge status={invoice.status} />
            </div>
          </div>
        </div>

        <div className="grid gap-4 py-4 sm:grid-cols-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">Billed to</p>
            <p className="mt-1 text-sm font-semibold text-ink-900">{patient?.name ?? "—"}</p>
            <p className="text-xs text-ink-500">
              {patient ? `${patient.age} yrs · ${patient.gender} · ${patient.bloodGroup}` : ""}
              <br />
              {patient?.phone}
              <br />
              {patient?.address}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">Consulted</p>
            <p className="mt-1 text-sm font-semibold text-ink-900">{doctor?.name ?? "—"}</p>
            <p className="text-xs text-ink-500">
              {doctor?.specialty}
              <br />
              {doctor?.room}
            </p>
          </div>
        </div>

        <table className="w-full text-sm">
          <thead>
            <tr className="border-y border-ink-200 text-left text-[10px] uppercase tracking-wide text-ink-400">
              <th className="py-2 font-semibold">Description</th>
              <th className="py-2 text-center font-semibold">Qty</th>
              <th className="py-2 text-right font-semibold">Rate</th>
              <th className="py-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {invoice.items.map((item, idx) => (
              <tr key={idx}>
                <td className="py-2 text-ink-800">{item.description}</td>
                <td className="py-2 text-center text-ink-600">{item.qty}</td>
                <td className="py-2 text-right text-ink-600">{money(item.unitPrice)}</td>
                <td className="py-2 text-right font-medium text-ink-900">
                  {money(item.qty * item.unitPrice)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 ml-auto w-full max-w-xs space-y-1 text-sm">
          <div className="flex justify-between text-ink-600">
            <span>Subtotal</span>
            <span>{money(totals.subtotal)}</span>
          </div>
          <div className="flex justify-between text-ink-600">
            <span>Tax ({invoice.taxPercent}%)</span>
            <span>{money(totals.tax)}</span>
          </div>
          <div className="flex justify-between border-t border-ink-300 pt-1.5 text-base font-bold text-ink-900">
            <span>Total</span>
            <span>{money(totals.total)}</span>
          </div>
        </div>

        <div className="mt-6 flex items-end justify-between border-t border-ink-100 pt-3 text-[11px] text-ink-500">
          <p>
            {invoice.notes || "Thank you for choosing ClinicPro."}
            <br />
            {invoice.status === "paid" ? `Paid via ${invoice.method || "Cash"}.` : "Payment pending."}
          </p>
          <p className="text-right">
            For ClinicPro
            <br />
            <span className="mt-6 inline-block border-t border-ink-300 pt-1">Authorised signatory</span>
          </p>
        </div>
      </div>
    </Modal>
  );
}

export function Billing() {
  const { invoices, patients, patientById, deleteInvoice, updateInvoice } = useClinic();
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | Invoice["status"]>("all");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Invoice | null>(null);
  const [preview, setPreview] = useState<Invoice | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Invoice | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invoices
      .filter((i) => (filter === "all" ? true : i.status === filter))
      .filter((i) => {
        if (!q) return true;
        const patient = patients.find((p) => p.id === i.patientId);
        return (
          i.number.toLowerCase().includes(q) ||
          (patient?.name.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => (b.date + b.number).localeCompare(a.date + a.number));
  }, [invoices, patients, query, filter]);

  const stats = useMemo(() => {
    const paid = invoices.filter((i) => i.status === "paid");
    const pending = invoices.filter((i) => i.status === "pending");
    return {
      collected: paid.reduce((s, i) => s + invoiceTotal(i).total, 0),
      outstanding: pending.reduce((s, i) => s + invoiceTotal(i).total, 0),
      count: invoices.length,
    };
  }, [invoices]);

  const openNew = () => {
    setEditing(null);
    setEditorOpen(true);
  };

  const exportCsv = () => {
    const rows = [
      ["Invoice", "Date", "Patient", "Status", "Method", "Total"],
      ...filtered.map((i) => [
        i.number,
        i.date,
        patientById(i.patientId)?.name ?? "",
        i.status,
        i.method,
        String(invoiceTotal(i).total),
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `clinicpro-invoices-${todayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast("CSV exported", "info");
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Billing"
        description="Create invoices, track payments and export your billing ledger."
        action={
          <>
            <button type="button" className="btn-secondary" onClick={exportCsv}>
              <Download size={16} />
              Export CSV
            </button>
            <button type="button" className="btn-primary" onClick={openNew}>
              <Plus size={16} />
              New invoice
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="card p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-ink-500">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sage-100 text-sage-600">
              <IndianRupee size={14} />
            </span>
            Collected
          </div>
          <p className="mt-2 font-display text-2xl font-semibold text-ink-900">{money(stats.collected)}</p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-ink-500">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
              <Receipt size={14} />
            </span>
            Outstanding
          </div>
          <p className="mt-2 font-display text-2xl font-semibold text-ink-900">{money(stats.outstanding)}</p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-ink-500">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink-100 text-ink-600">
              <CheckCircle2 size={14} />
            </span>
            Invoices
          </div>
          <p className="mt-2 font-display text-2xl font-semibold text-ink-900">{stats.count}</p>
        </div>
      </div>

      <SectionCard bodyClassName="">
        <div className="flex flex-col gap-2 border-b border-ink-100 p-3 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-center gap-2 rounded-lg border border-ink-200 bg-white px-3 py-2">
            <Search size={15} className="text-ink-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search invoice number or patient…"
              className="w-full bg-transparent text-sm outline-none placeholder:text-ink-400"
              aria-label="Search invoices"
            />
          </div>
          <div className="flex gap-1.5">
            {(["all", "paid", "pending"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition ${
                  filter === f ? "bg-ink-900 text-white" : "bg-ink-100 text-ink-600 hover:bg-ink-200"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Receipt size={22} />}
            title="No invoices found"
            description="Create an invoice after a consultation, or adjust your search and filters."
            action={
              <button type="button" className="btn-primary" onClick={openNew}>
                <Plus size={16} /> New invoice
              </button>
            }
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[760px] text-sm">
                <thead>
                  <tr className="border-b border-ink-100 text-left text-[11px] uppercase tracking-wide text-ink-400">
                    <th className="px-5 py-3 font-semibold">Invoice</th>
                    <th className="px-3 py-3 font-semibold">Patient</th>
                    <th className="px-3 py-3 font-semibold">Date</th>
                    <th className="px-3 py-3 font-semibold">Method</th>
                    <th className="px-3 py-3 text-right font-semibold">Total</th>
                    <th className="px-3 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {filtered.map((inv) => (
                    <tr key={inv.id} className="transition hover:bg-ink-50/60">
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          onClick={() => setPreview(inv)}
                          className="font-medium text-ink-900 hover:text-brand-700"
                        >
                          {inv.number}
                        </button>
                      </td>
                      <td className="px-3 py-3 text-xs text-ink-700">{patientById(inv.patientId)?.name ?? "—"}</td>
                      <td className="px-3 py-3 text-xs text-ink-500">{formatDate(inv.date)}</td>
                      <td className="px-3 py-3 text-xs text-ink-500">{inv.method || "—"}</td>
                      <td className="px-3 py-3 text-right text-xs font-semibold text-ink-900">
                        {money(invoiceTotal(inv).total)}
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge status={inv.status} />
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-1">
                          {inv.status === "pending" && (
                            <button
                              type="button"
                              onClick={() => {
                                updateInvoice({ ...inv, status: "paid", method: inv.method || "Cash" });
                                toast("Marked as paid");
                              }}
                              className="rounded-lg p-1.5 text-ink-400 hover:bg-sage-100 hover:text-sage-800"
                              title="Mark paid"
                              aria-label="Mark paid"
                            >
                              <CheckCircle2 size={16} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(inv);
                              setEditorOpen(true);
                            }}
                            className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-ink-700"
                            title="Edit invoice"
                            aria-label="Edit invoice"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPreview(inv)}
                            className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-ink-700"
                            title="View invoice"
                            aria-label="View invoice"
                          >
                            <Printer size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(inv)}
                            className="rounded-lg p-1.5 text-ink-400 hover:bg-[#fdeaea] hover:text-[#c2382f]"
                            title="Delete invoice"
                            aria-label="Delete invoice"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-ink-100 lg:hidden">
              {filtered.map((inv) => (
                <li key={inv.id} className="px-4 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <button type="button" className="min-w-0 text-left" onClick={() => setPreview(inv)}>
                      <p className="truncate text-sm font-semibold text-ink-900">{inv.number}</p>
                      <p className="truncate text-xs text-ink-500">
                        {patientById(inv.patientId)?.name} · {formatDate(inv.date)}
                      </p>
                    </button>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-ink-900">{money(invoiceTotal(inv).total)}</p>
                      <div className="mt-1 flex justify-end">
                        <StatusBadge status={inv.status} />
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </SectionCard>

      <InvoiceEditor
        key={editing?.id ?? "new"}
        open={editorOpen}
        onClose={() => {
          setEditorOpen(false);
          setEditing(null);
        }}
        invoice={editing}
      />
      {preview && <InvoicePrint invoice={preview} onClose={() => setPreview(null)} />}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete invoice?"
        message={`Invoice ${deleteTarget?.number ?? ""} will be permanently removed from the ledger.`}
        onConfirm={() => {
          if (deleteTarget) {
            deleteInvoice(deleteTarget.id);
            toast("Invoice deleted");
          }
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
