import { useCallback, useEffect, useState } from 'react';
import {
  createFaq,
  deleteFaq,
  fetchAdminFaqs,
  updateFaq,
  type FaqItem,
  type UpsertFaqBody,
} from './adminApi';
import { getApiErrorMessage } from './api';
import { confirmAction } from './confirmAction';

const emptyForm: UpsertFaqBody = {
  questionAr: '',
  questionEn: '',
  answerAr: '',
  answerEn: '',
  sortOrder: 0,
  isActive: true,
};

export function FaqPanel({ onMessage }: { onMessage: (msg: string) => void }) {
  const [items, setItems] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<UpsertFaqBody>(emptyForm);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await fetchAdminFaqs(true));
    } catch (e) {
      onMessage(getApiErrorMessage(e, 'تعذر تحميل الأسئلة الشائعة'));
    } finally {
      setLoading(false);
    }
  }, [onMessage]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...emptyForm, sortOrder: (items[items.length - 1]?.sortOrder ?? 0) + 10 });
    setModalOpen(true);
  };

  const openEdit = (item: FaqItem) => {
    setEditingId(item.id);
    setForm({
      questionAr: item.questionAr,
      questionEn: item.questionEn,
      answerAr: item.answerAr,
      answerEn: item.answerEn,
      sortOrder: item.sortOrder,
      isActive: item.isActive,
    });
    setModalOpen(true);
  };

  const save = async () => {
    if (!form.questionAr.trim() || !form.questionEn.trim() || !form.answerAr.trim() || !form.answerEn.trim()) {
      onMessage('أكمل السؤال والإجابة بالعربية والإنجليزية');
      return;
    }
    setBusy(true);
    try {
      if (editingId) {
        await updateFaq(editingId, form);
        onMessage('تم تحديث السؤال');
      } else {
        await createFaq(form);
        onMessage('تم إضافة السؤال');
      }
      setModalOpen(false);
      await load();
    } catch (e) {
      onMessage(getApiErrorMessage(e, 'تعذر حفظ السؤال'));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (item: FaqItem) => {
    const ok = await confirmAction({
      title: 'حذف السؤال',
      message: item.questionAr,
      confirmLabel: 'حذف',
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      await deleteFaq(item.id);
      onMessage('تم حذف السؤال');
      await load();
    } catch (e) {
      onMessage(getApiErrorMessage(e, 'تعذر حذف السؤال'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card panel-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <h3 className="panel-title" style={{ margin: 0 }}>
          الأسئلة الشائعة
        </h3>
        <button className="btn" type="button" onClick={openCreate} disabled={busy}>
          إضافة سؤال
        </button>
      </div>

      {loading ? (
        <p style={{ color: 'var(--muted)' }}>جاري التحميل…</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>الترتيب</th>
                <th>السؤال</th>
                <th>الحالة</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td dir="ltr">{item.sortOrder}</td>
                  <td>
                    <div className="name-cell">
                      <strong>{item.questionAr}</strong>
                      <span className="name-en">{item.questionEn}</span>
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${item.isActive ? 'active' : 'inactive'}`}>
                      {item.isActive ? 'نشط' : 'متوقف'}
                    </span>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button className="btn btn-ghost" type="button" onClick={() => openEdit(item)} disabled={busy}>
                      تعديل
                    </button>{' '}
                    <button className="btn btn-ghost" type="button" onClick={() => void remove(item)} disabled={busy}>
                      حذف
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {items.length === 0 ? <p style={{ color: 'var(--muted)', marginTop: 12 }}>لا توجد أسئلة بعد</p> : null}
        </div>
      )}

      {modalOpen ? (
        <div className="modal-backdrop" onClick={() => !busy && setModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560, width: '92%' }}>
            <div className="modal-head">
              <div className="modal-head-row">
                <h3 style={{ margin: 0 }}>{editingId ? 'تعديل سؤال' : 'سؤال جديد'}</h3>
                <button
                  type="button"
                  className="modal-close-btn"
                  onClick={() => setModalOpen(false)}
                  disabled={busy}
                  aria-label="إغلاق"
                >
                  ×
                </button>
              </div>
            </div>
            <div className="modal-body">
              <div className="field">
                <label>السؤال (عربي)</label>
                <input
                  className="input"
                  value={form.questionAr}
                  onChange={(e) => setForm((f) => ({ ...f, questionAr: e.target.value }))}
                />
              </div>
              <div className="field">
                <label>Question (English)</label>
                <input
                  className="input"
                  value={form.questionEn}
                  onChange={(e) => setForm((f) => ({ ...f, questionEn: e.target.value }))}
                  dir="ltr"
                />
              </div>
              <div className="field">
                <label>الإجابة (عربي)</label>
                <textarea
                  className="input"
                  rows={4}
                  value={form.answerAr}
                  onChange={(e) => setForm((f) => ({ ...f, answerAr: e.target.value }))}
                />
              </div>
              <div className="field">
                <label>Answer (English)</label>
                <textarea
                  className="input"
                  rows={4}
                  value={form.answerEn}
                  onChange={(e) => setForm((f) => ({ ...f, answerEn: e.target.value }))}
                  dir="ltr"
                />
              </div>
              <div className="field">
                <label>الترتيب</label>
                <input
                  className="input"
                  type="number"
                  value={form.sortOrder}
                  onChange={(e) => setForm((f) => ({ ...f, sortOrder: Number(e.target.value) || 0 }))}
                  dir="ltr"
                />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                />
                ظاهر في التطبيق
              </label>
            </div>
            <div className="modal-actions modal-actions-split">
              <button className="btn secondary" type="button" onClick={() => setModalOpen(false)} disabled={busy}>
                إلغاء
              </button>
              <button className="btn" type="button" onClick={() => void save()} disabled={busy}>
                حفظ
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
