import { useCallback, useEffect, useState } from 'react';
import { CreditCard, Download, Plus, Printer } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import {
  Button,
  EmptyState,
  Field,
  inputClassName,
  LoadingSkeleton,
  Modal,
  PageHeader,
  StatCard,
  StatusText,
  Toast,
} from '@/src/components/common/UI';
import { apiPost, exportCsvReport } from '@/src/services/api';
import {
  addFeeStructure,
  addPayment,
  fetchFeeStructures,
  fetchPayments,
  fetchStudents,
} from '@/src/services/db';
import { formatDateShort, formatINR, todayISO } from '@/src/utils/format';
import type { FeeStatus, FeeStructure, Payment, PaymentMethod, Student } from '@/src/types';

export function FeesPage() {
  const { user, activeRole, isActualAdmin } = useAuth();
  const isAdmin = isActualAdmin && activeRole === 'ADMIN';

  const [structures, setStructures] = useState<FeeStructure[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [payModal, setPayModal] = useState(false);
  const [structModal, setStructModal] = useState(false);
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const [payForm, setPayForm] = useState({
    studentId: '',
    feeTitle: 'Class 10 Board Prep Term II',
    amountPaid: 41000,
    totalDue: 41000,
    method: 'UPI' as PaymentMethod,
    status: 'PAID' as FeeStatus,
  });

  const [structForm, setStructForm] = useState({
    title: '',
    className: 'Class 10',
    academicYear: '2026-27',
    tuitionFee: 28000,
    labFee: 4500,
    transportFee: 6500,
    libraryFee: 2000,
    dueDate: '2027-01-31',
    installment: 'Term II',
  });

  const load = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const [fs, py, st] = await Promise.all([
        fetchFeeStructures(),
        fetchPayments(isAdmin, user.uid, activeRole),
        isAdmin ? fetchStudents(true, user.uid, activeRole) : Promise.resolve([]),
      ]);
      setStructures(fs);
      setPayments(py);
      setStudents(st);
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Failed to load fee data.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [user?.uid, activeRole, isAdmin]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalCollected = payments.reduce((sum, p) => sum + (p.amountPaid || 0), 0);
  const totalDue = payments.reduce((sum, p) => sum + (p.totalDue || 0), 0);
  const totalPending = Math.max(0, totalDue - totalCollected);

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === payForm.studentId) || students[0];
    if (!stu) return;
    setSaving(true);
    try {
      const check = await apiPost('/api/validate/fee', {
        studentName: stu.name,
        className: stu.className,
        feeTitle: payForm.feeTitle,
        amountPaid: Number(payForm.amountPaid),
        totalDue: Number(payForm.totalDue),
        method: payForm.method,
        status: payForm.status,
      });
      if (!check.ok) {
        setToast({ msg: check.error || 'Invalid fee payment details.', type: 'error' });
        return;
      }
      await addPayment({
        receiptNo: `RCPT-${new Date().getFullYear()}-${Math.floor(500 + Math.random() * 499)}`,
        studentId: stu.id,
        ownerUid: stu.ownerUid,
        parentUid: stu.parentUid,
        studentName: stu.name,
        className: stu.className,
        feeTitle: payForm.feeTitle.trim(),
        amountPaid: Number(payForm.amountPaid),
        totalDue: Number(payForm.totalDue),
        method: payForm.method,
        status: payForm.status,
        paidAt: payForm.status === 'PENDING' ? undefined : todayISO(),
      });
      setPayModal(false);
      setToast({ msg: 'Payment receipt recorded.', type: 'success' });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Failed to record payment.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleAddStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const totalAmount =
        Number(structForm.tuitionFee) +
        Number(structForm.labFee) +
        Number(structForm.transportFee) +
        Number(structForm.libraryFee);
      await addFeeStructure({
        ...structForm,
        tuitionFee: Number(structForm.tuitionFee),
        labFee: Number(structForm.labFee),
        transportFee: Number(structForm.transportFee),
        libraryFee: Number(structForm.libraryFee),
        totalAmount,
      });
      setStructModal(false);
      setToast({ msg: 'Fee structure saved.', type: 'success' });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Could not save fee structure.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Fees & INR Receipts"
        description="Manage fee structures, track pending balances, record UPI/NEFT payments, and print receipts."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              disabled={payments.length === 0}
              onClick={() =>
                void exportCsvReport(
                  'Fee Payments',
                  ['Receipt No', 'Student', 'Class', 'Fee Title', 'Paid (INR)', 'Total Due (INR)', 'Method', 'Status'],
                  payments.map((p) => [p.receiptNo, p.studentName, p.className, p.feeTitle, p.amountPaid, p.totalDue, p.method, p.status]),
                )
              }
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </Button>
            {isAdmin && (
              <>
                <Button variant="secondary" size="sm" onClick={() => setStructModal(true)}>
                  Add Fee Structure
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    setPayForm((p) => ({ ...p, studentId: students[0]?.id || '' }));
                    setPayModal(true);
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Record Payment
                </Button>
              </>
            )}
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Collected" value={formatINR(totalCollected)} meta={`${payments.filter((p) => p.status === 'PAID').length} settled receipts`} icon={<CreditCard className="w-4 h-4" />} />
        <StatCard label="Pending Balance" value={formatINR(totalPending)} meta={`${payments.filter((p) => p.status !== 'PAID').length} open invoices`} />
        <StatCard label="Fee Structures" value={structures.length} meta="Academic Year 2026-27" />
      </div>

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {structures.map((fs) => (
              <div key={fs.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <div className="text-xs text-slate-500">{fs.className} · {fs.installment || fs.academicYear}</div>
                <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-white">{fs.title}</h3>
                <div className="mt-3 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {formatINR(fs.totalAmount)}
                </div>
                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 space-y-1 tabular-nums">
                  <div className="flex justify-between"><span>Tuition</span><span>{formatINR(fs.tuitionFee)}</span></div>
                  <div className="flex justify-between"><span>Lab &amp; Library</span><span>{formatINR((fs.labFee || 0) + (fs.libraryFee || 0))}</span></div>
                  <div className="flex justify-between"><span>Transport</span><span>{formatINR(fs.transportFee || 0)}</span></div>
                  <div className="flex justify-between pt-1 text-slate-700 dark:text-slate-300 font-medium">
                    <span>Due Date</span><span>{formatDateShort(fs.dueDate)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Payment Ledger</h2>
            </div>
            {payments.length === 0 ? (
              <EmptyState icon={<CreditCard className="w-5 h-5" />} title="No payments yet" description="Recorded fee payments and downloadable receipts will appear here." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium text-slate-500 bg-slate-50/70 dark:bg-slate-900">
                      <th className="px-4 py-3">Receipt No</th>
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">Fee Head</th>
                      <th className="px-4 py-3 text-right">Paid</th>
                      <th className="px-4 py-3 text-right">Total Due</th>
                      <th className="px-4 py-3">Method</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums">{p.receiptNo}</td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900 dark:text-white">{p.studentName}</div>
                          <div className="text-xs text-slate-500">{p.className}</div>
                        </td>
                        <td className="px-4 py-3 text-xs">{p.feeTitle}</td>
                        <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">{formatINR(p.amountPaid)}</td>
                        <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">{formatINR(p.totalDue)}</td>
                        <td className="px-4 py-3 text-xs">{p.method}</td>
                        <td className="px-4 py-3"><StatusText status={p.status} /></td>
                        <td className="px-4 py-3 text-right">
                          <Button size="sm" variant="ghost" onClick={() => setReceipt(p)}>
                            <Printer className="w-3.5 h-3.5" />
                            View
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      <Modal open={payModal} title="Record Fee Payment" onClose={() => setPayModal(false)}>
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <Field label="Student" required>
            <select required value={payForm.studentId} onChange={(e) => setPayForm({ ...payForm, studentId: e.target.value })} className={inputClassName}>
              {students.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.className})</option>)}
            </select>
          </Field>
          <Field label="Fee Title" required>
            <input required value={payForm.feeTitle} onChange={(e) => setPayForm({ ...payForm, feeTitle: e.target.value })} className={inputClassName} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Amount Paid (INR)" required>
              <input type="number" min={0} required value={payForm.amountPaid} onChange={(e) => setPayForm({ ...payForm, amountPaid: Number(e.target.value) })} className={inputClassName} />
            </Field>
            <Field label="Total Due (INR)" required>
              <input type="number" min={0} required value={payForm.totalDue} onChange={(e) => setPayForm({ ...payForm, totalDue: Number(e.target.value) })} className={inputClassName} />
            </Field>
            <Field label="Payment Method">
              <select value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value as PaymentMethod })} className={inputClassName}>
                <option value="UPI">UPI</option>
                <option value="NEFT">NEFT / RTGS</option>
                <option value="CARD">Card</option>
                <option value="CASH">Cash</option>
              </select>
            </Field>
            <Field label="Status">
              <select value={payForm.status} onChange={(e) => setPayForm({ ...payForm, status: e.target.value as FeeStatus })} className={inputClassName}>
                <option value="PAID">Paid</option>
                <option value="PARTIAL">Partial</option>
                <option value="PENDING">Pending</option>
              </select>
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="secondary" onClick={() => setPayModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Receipt</Button>
          </div>
        </form>
      </Modal>

      <Modal open={structModal} title="Add Fee Structure" onClose={() => setStructModal(false)}>
        <form onSubmit={handleAddStructure} className="space-y-4">
          <Field label="Title" required>
            <input required value={structForm.title} onChange={(e) => setStructForm({ ...structForm, title: e.target.value })} placeholder="Class 9 Term II Fees" className={inputClassName} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Class" required>
              <input required value={structForm.className} onChange={(e) => setStructForm({ ...structForm, className: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Due Date" required>
              <input type="date" required value={structForm.dueDate} onChange={(e) => setStructForm({ ...structForm, dueDate: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Tuition Fee (INR)" required>
              <input type="number" min={0} required value={structForm.tuitionFee} onChange={(e) => setStructForm({ ...structForm, tuitionFee: Number(e.target.value) })} className={inputClassName} />
            </Field>
            <Field label="Lab Fee (INR)">
              <input type="number" min={0} value={structForm.labFee} onChange={(e) => setStructForm({ ...structForm, labFee: Number(e.target.value) })} className={inputClassName} />
            </Field>
            <Field label="Transport Fee (INR)">
              <input type="number" min={0} value={structForm.transportFee} onChange={(e) => setStructForm({ ...structForm, transportFee: Number(e.target.value) })} className={inputClassName} />
            </Field>
            <Field label="Library Fee (INR)">
              <input type="number" min={0} value={structForm.libraryFee} onChange={(e) => setStructForm({ ...structForm, libraryFee: Number(e.target.value) })} className={inputClassName} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="secondary" onClick={() => setStructModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Structure</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(receipt)} title="Official Fee Receipt" onClose={() => setReceipt(null)}>
        {receipt && (
          <div className="space-y-4">
            <div className="border-b border-slate-200 dark:border-slate-800 pb-3 flex justify-between items-start">
              <div>
                <div className="font-bold text-lg">EDUVANTA Academy</div>
                <div className="text-xs text-slate-500 font-mono">{receipt.receiptNo}</div>
              </div>
              <StatusText status={receipt.status} />
            </div>
            <div className="space-y-2 text-sm tabular-nums">
              <div className="flex justify-between"><span className="text-slate-500">Student</span><span className="font-medium">{receipt.studentName}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Class</span><span>{receipt.className}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Fee Head</span><span>{receipt.feeTitle}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Method</span><span>{receipt.method}</span></div>
              <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-800 font-bold text-base">
                <span>Amount Paid</span>
                <span>{formatINR(receipt.amountPaid)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-500">
                <span>Total Due</span><span>{formatINR(receipt.totalDue)}</span>
              </div>
            </div>
            <div className="flex justify-end pt-3 no-print">
              <Button size="sm" onClick={() => window.print()}>
                <Printer className="w-3.5 h-3.5" />
                Print Receipt
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
