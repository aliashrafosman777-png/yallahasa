import { useEffect, useMemo, useState } from 'react';
import {
  createSchoolYear,
  createSchoolType,
  createSubject as apiCreateSubject,
  deleteSchoolType,
  deleteSubject as apiDeleteSubject,
  fetchAdminSchoolYears,
  fetchAdminSchoolTypes,
  fetchAdminSubjects,
  linkSubject as apiLinkSubject,
  unlinkSubject as apiUnlinkSubject,
  updateSchoolYear,
  updateSchoolType,
  updateSubject as apiUpdateSubject,
} from './adminApi';
import { api, getApiErrorMessage } from './api';
import { confirmAction } from './confirmAction';
import { STAGE_LABEL_AR } from './egyptSchoolYears';
import { MultiSelectDropdown } from './SelectDropdown';
import type {
  CatalogLinkedSubject,
  CatalogMasterSubject,
  CatalogSchoolType,
  CatalogSchoolYear,
} from './types';
import { refreshCountries, useCountries } from './useCountries';

type Subject = CatalogLinkedSubject;
type SchoolType = CatalogSchoolType;
type MasterSubject = CatalogMasterSubject;

function ActiveBadge({ active }: { active: boolean }) {
  return (
    <span className={`badge ${active ? 'active' : 'inactive'}`}>{active ? 'نشط' : 'متوقف'}</span>
  );
}

function BilingualName({ ar, en }: { ar: string; en?: string }) {
  return (
    <div className="name-cell">
      <strong>{ar}</strong>
      {en ? <span className="name-en">{en}</span> : null}
    </div>
  );
}

export function CatalogPanel({ onMessage }: { onMessage: (msg: string) => void }) {
  const [country, setCountry] = useState('EG');
  const countries = useCountries();
  const [newCountry, setNewCountry] = useState({ code: '', nameAr: '', nameEn: '', currencyCode: '' });
  const [addingCountry, setAddingCountry] = useState(false);

  const addCountry = async () => {
    setAddingCountry(true);
    try {
      await api.post('/api/countries', {
        ...newCountry,
        code: newCountry.code.trim().toUpperCase(),
        currencyCode: newCountry.currencyCode.trim().toUpperCase(),
      });
      await refreshCountries();
      setCountry(newCountry.code.trim().toUpperCase());
      setNewCountry({ code: '', nameAr: '', nameEn: '', currencyCode: '' });
      onMessage('تمت إضافة الدولة وعملتها');
    } catch (error) {
      onMessage(getApiErrorMessage(error, 'تعذرت إضافة الدولة'));
    } finally {
      setAddingCountry(false);
    }
  };
  const [types, setTypes] = useState<SchoolType[]>([]);
  const [schoolYears, setSchoolYears] = useState<CatalogSchoolYear[]>([]);
  const [masterSubjects, setMasterSubjects] = useState<MasterSubject[]>([]);
  const [selectedTypeId, setSelectedTypeId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [typeQuery, setTypeQuery] = useState('');
  const [libraryQuery, setLibraryQuery] = useState('');

  const [typeModalOpen, setTypeModalOpen] = useState(false);
  const [yearModalOpen, setYearModalOpen] = useState(false);
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [typeForm, setTypeForm] = useState({ nameAr: '', nameEn: '', sortOrder: '0', isActive: true });
  const [editingTypeId, setEditingTypeId] = useState<string | null>(null);
  const [editingYearId, setEditingYearId] = useState<string | null>(null);
  const [yearForm, setYearForm] = useState<{
    code: string;
    nameAr: string;
    nameEn: string;
    stage: CatalogSchoolYear['stage'];
    sortOrder: string;
    isActive: boolean;
  }>({ code: '', nameAr: '', nameEn: '', stage: 'primary', sortOrder: '0', isActive: true });
  const [subjectForm, setSubjectForm] = useState({ nameAr: '', nameEn: '', sortOrder: '0', isActive: true });
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [linkTypeIds, setLinkTypeIds] = useState<string[]>([]);

  const selectedType = useMemo(
    () => types.find((t) => t.id === selectedTypeId) || null,
    [types, selectedTypeId]
  );

  const linkedIds = useMemo(
    () => new Set((selectedType?.subjects || []).map((s) => s.id)),
    [selectedType]
  );

  const attachableSubjects = useMemo(
    () => masterSubjects.filter((s) => s.isActive !== false && !linkedIds.has(s.id)),
    [masterSubjects, linkedIds]
  );

  const filteredTypes = useMemo(() => {
    const q = typeQuery.trim().toLowerCase();
    if (!q) return types;
    return types.filter(
      (t) =>
        t.nameAr.toLowerCase().includes(q) ||
        (t.nameEn || '').toLowerCase().includes(q)
    );
  }, [types, typeQuery]);

  const filteredLibrary = useMemo(() => {
    const q = libraryQuery.trim().toLowerCase();
    if (!q) return masterSubjects;
    return masterSubjects.filter(
      (s) =>
        s.nameAr.toLowerCase().includes(q) ||
        (s.nameEn || '').toLowerCase().includes(q) ||
        (s.schoolTypes || []).some((t) => t.nameAr.toLowerCase().includes(q))
    );
  }, [masterSubjects, libraryQuery]);

  const countryLabel = useMemo(
    () => countries.find((c) => c.code === country)?.label || country,
    [countries, country]
  );

  const typeOptions = useMemo(
    () => types.map((t) => ({ value: t.id, label: t.nameAr })),
    [types]
  );

  const load = async (keepSelection = true) => {
    setLoading(true);
    try {
      const [yearsData, typesData, subjectsData] = await Promise.all([
        fetchAdminSchoolYears({ countryCode: country, includeInactive: true }),
        fetchAdminSchoolTypes({ countryCode: country, includeInactive: true }),
        fetchAdminSubjects({ countryCode: country, includeInactive: true }),
      ]);
      setSchoolYears(yearsData || []);
      setTypes(typesData || []);
      setMasterSubjects(subjectsData || []);
      if (!keepSelection || !typesData?.some((t) => t.id === selectedTypeId)) {
        setSelectedTypeId(typesData?.[0]?.id ?? null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(false).catch(() => onMessage('تعذّر تحميل كتالوج التعليم'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [country]);

  const resetTypeForm = () => {
    setEditingTypeId(null);
    setTypeForm({ nameAr: '', nameEn: '', sortOrder: '0', isActive: true });
  };

  const resetYearForm = () => {
    setEditingYearId(null);
    const nextOrder = schoolYears.reduce((max, year) => Math.max(max, year.sortOrder), 0) + 1;
    setYearForm({
      code: `${country}-`,
      nameAr: '',
      nameEn: '',
      stage: 'primary',
      sortOrder: String(nextOrder),
      isActive: true,
    });
  };

  const openCreateYear = () => {
    resetYearForm();
    setYearModalOpen(true);
  };

  const openEditYear = (year: CatalogSchoolYear) => {
    setEditingYearId(year.id);
    setYearForm({
      code: year.code,
      nameAr: year.nameAr,
      nameEn: year.nameEn,
      stage: year.stage,
      sortOrder: String(year.sortOrder),
      isActive: year.isActive,
    });
    setYearModalOpen(true);
  };

  const saveYear = async () => {
    if (!yearForm.code.trim() || !yearForm.nameAr.trim() || !yearForm.nameEn.trim()) {
      onMessage('الكود والاسم العربي والاسم الإنجليزي مطلوبة');
      return;
    }
    setBusy(true);
    try {
      const body = {
        code: yearForm.code.trim().toUpperCase(),
        countryCode: country,
        nameAr: yearForm.nameAr.trim(),
        nameEn: yearForm.nameEn.trim(),
        stage: yearForm.stage,
        sortOrder: Number(yearForm.sortOrder) || 0,
        isActive: yearForm.isActive,
      };
      if (editingYearId) {
        await updateSchoolYear(editingYearId, body);
        onMessage('تم تحديث السنة الدراسية');
      } else {
        await createSchoolYear(body);
        onMessage('تم إضافة السنة الدراسية وستظهر في التطبيق');
      }
      setYearModalOpen(false);
      resetYearForm();
      await load();
    } catch (e: any) {
      onMessage(getApiErrorMessage(e, 'فشل حفظ السنة الدراسية'));
    } finally {
      setBusy(false);
    }
  };

  const resetSubjectForm = () => {
    setEditingSubjectId(null);
    setSubjectForm({ nameAr: '', nameEn: '', sortOrder: '0', isActive: true });
    setLinkTypeIds(selectedTypeId ? [selectedTypeId] : []);
  };

  const openCreateType = () => {
    resetTypeForm();
    setTypeModalOpen(true);
  };

  const openEditType = (t: SchoolType) => {
    setEditingTypeId(t.id);
    setTypeForm({
      nameAr: t.nameAr,
      nameEn: t.nameEn,
      sortOrder: String(t.sortOrder ?? 0),
      isActive: t.isActive,
    });
    setSelectedTypeId(t.id);
    setTypeModalOpen(true);
  };

  const openCreateSubject = () => {
    resetSubjectForm();
    setSubjectModalOpen(true);
  };

  const openEditSubject = (s: Subject | MasterSubject) => {
    setEditingSubjectId(s.id);
    setSubjectForm({
      nameAr: s.nameAr,
      nameEn: s.nameEn,
      sortOrder: String(s.sortOrder ?? 0),
      isActive: s.isActive,
    });
    const fromMaster = masterSubjects.find((m) => m.id === s.id);
    setLinkTypeIds(
      fromMaster?.schoolTypeIds?.length
        ? [...fromMaster.schoolTypeIds]
        : selectedTypeId
          ? [selectedTypeId]
          : []
    );
    setSubjectModalOpen(true);
  };

  const saveType = async () => {
    if (!typeForm.nameAr.trim()) {
      onMessage('اسم نوع المدرسة بالعربية مطلوب');
      return;
    }
    setBusy(true);
    try {
      const body = {
        countryCode: country,
        nameAr: typeForm.nameAr.trim(),
        nameEn: typeForm.nameEn.trim(),
        sortOrder: Number(typeForm.sortOrder) || 0,
        isActive: typeForm.isActive,
      };
      if (editingTypeId) {
        await updateSchoolType(editingTypeId, body);
        onMessage('تم تحديث نوع المدرسة');
      } else {
        await createSchoolType(body);
        onMessage('تم إضافة نوع المدرسة');
      }
      setTypeModalOpen(false);
      resetTypeForm();
      await load();
    } catch (e: any) {
      onMessage(getApiErrorMessage(e, 'فشل حفظ نوع المدرسة'));
    } finally {
      setBusy(false);
    }
  };

  const deleteType = async (id: string) => {
    const ok = await confirmAction({
      title: 'حذف نوع المدرسة؟',
      message: 'تبقى المواد المشتركة مرتبطة بالأنواع الأخرى.',
      confirmLabel: 'حذف',
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      await deleteSchoolType(id);
      onMessage('تم حذف نوع المدرسة');
      setTypeModalOpen(false);
      resetTypeForm();
      await load(false);
    } catch (e: any) {
      onMessage(getApiErrorMessage(e, 'فشل الحذف'));
    } finally {
      setBusy(false);
    }
  };

  const saveSubject = async () => {
    if (!subjectForm.nameAr.trim()) {
      onMessage('اسم المادة بالعربية مطلوب');
      return;
    }
    const typeIds = linkTypeIds.length
      ? linkTypeIds
      : selectedTypeId
        ? [selectedTypeId]
        : [];
    if (!editingSubjectId && typeIds.length === 0) {
      onMessage('اختر نوع مدرسة واحداً على الأقل لربط المادة');
      return;
    }
    setBusy(true);
    try {
      const body = {
        countryCode: country,
        nameAr: subjectForm.nameAr.trim(),
        nameEn: subjectForm.nameEn.trim(),
        sortOrder: Number(subjectForm.sortOrder) || 0,
        isActive: subjectForm.isActive,
        schoolTypeIds: typeIds,
        schoolTypeId: typeIds[0] || undefined,
      };
      if (editingSubjectId) {
        await apiUpdateSubject(editingSubjectId, body);
        onMessage('تم تحديث المادة والربط');
      } else {
        await apiCreateSubject(body);
        onMessage('تم إضافة المادة وربطها');
      }
      setSubjectModalOpen(false);
      resetSubjectForm();
      await load();
    } catch (e: any) {
      onMessage(getApiErrorMessage(e, 'فشل حفظ المادة'));
    } finally {
      setBusy(false);
    }
  };

  const unlinkSubject = async (subjectId: string) => {
    if (!selectedTypeId) return;
    const ok = await confirmAction({
      title: 'فك ربط المادة؟',
      message: 'سيتم فك الربط من نوع المدرسة الحالي فقط.',
      confirmLabel: 'فك الربط',
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      await apiUnlinkSubject(subjectId, selectedTypeId);
      onMessage('تم فك الربط');
      await load();
    } catch (e: any) {
      onMessage(getApiErrorMessage(e, 'فشل فك الربط'));
    } finally {
      setBusy(false);
    }
  };

  const attachSubject = async (subjectId: string) => {
    if (!selectedTypeId) return;
    setBusy(true);
    try {
      await apiLinkSubject(subjectId, {
        schoolTypeId: selectedTypeId,
        sortOrder: 0,
        isActive: true,
      });
      onMessage('تم ربط المادة بنوع المدرسة');
      await load();
    } catch (e: any) {
      onMessage(getApiErrorMessage(e, 'فشل الربط'));
    } finally {
      setBusy(false);
    }
  };

  const deleteSubject = async (id: string) => {
    const ok = await confirmAction({
      title: 'حذف المادة نهائياً؟',
      message: 'ستُحذف من جميع أنواع المدارس في هذه الدولة.',
      confirmLabel: 'حذف',
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      await apiDeleteSubject(id);
      onMessage('تم حذف المادة');
      setSubjectModalOpen(false);
      resetSubjectForm();
      await load();
    } catch (e: any) {
      onMessage(getApiErrorMessage(e, 'فشل الحذف'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="catalog">
      <div className="card panel-card" style={{ marginBottom: 16 }}>
        <div className="section-head"><h3 className="panel-title">الدول والعملات</h3></div>
        <div className="field-grid">
          {countries.map((item) => (
            <div className="catalog-stat" key={item.code}>
              <span className="catalog-stat-value" style={{ fontSize: 14 }}>{item.label} ({item.code})</span>
              <span className="catalog-stat-label">{item.currencyCode || '—'}</span>
            </div>
          ))}
        </div>
        <div className="field-grid" style={{ marginTop: 16 }}>
          <label className="field">رمز الدولة (ISO 3166-1)<input className="input" maxLength={2} value={newCountry.code} onChange={(e) => setNewCountry({ ...newCountry, code: e.target.value })} /></label>
          <label className="field">الاسم بالعربية<input className="input" maxLength={100} value={newCountry.nameAr} onChange={(e) => setNewCountry({ ...newCountry, nameAr: e.target.value })} /></label>
          <label className="field">English name<input className="input" maxLength={100} value={newCountry.nameEn} onChange={(e) => setNewCountry({ ...newCountry, nameEn: e.target.value })} /></label>
          <label className="field">رمز العملة (ISO 4217)<input className="input" maxLength={3} value={newCountry.currencyCode} onChange={(e) => setNewCountry({ ...newCountry, currencyCode: e.target.value })} /></label>
        </div>
        <button type="button" className="btn sm" onClick={addCountry} disabled={addingCountry || !newCountry.code || !newCountry.nameAr || !newCountry.nameEn || !newCountry.currencyCode}>+ إضافة دولة</button>
      </div>
      <div className="card panel-card" style={{ marginBottom: 16 }}>
        <div className="section-head" style={{ marginBottom: 10 }}>
          <p className="catalog-intro-title">السنوات الدراسية — {countryLabel}</p>
          <button type="button" className="btn sm" onClick={openCreateYear}>
            + سنة دراسية جديدة
          </button>
        </div>
        <div className="field-grid">
          {schoolYears.map((y) => (
            <div
              key={y.id}
              className={`catalog-stat ${!y.isActive ? 'row-dim' : ''}`}
              style={{ textAlign: 'start', cursor: 'pointer' }}
              role="button"
              tabIndex={0}
              onClick={() => openEditYear(y)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') openEditYear(y);
              }}
            >
              <span className="catalog-stat-label">{STAGE_LABEL_AR[y.stage]}</span>
              <span className="catalog-stat-value" style={{ fontSize: 14 }}>
                {y.nameAr}
              </span>
              <span className="catalog-stat-label">{y.code} · ترتيب {y.sortOrder}</span>
            </div>
          ))}
          {schoolYears.length === 0 ? (
            <div className="empty-state compact">
              <p>لا توجد سنوات دراسية لهذه الدولة</p>
            </div>
          ) : null}
        </div>
      </div>

      <div className="catalog-toolbar card">
        <div className="field catalog-country">
          <label>الدولة</label>
          <select className="input" value={country} onChange={(e) => setCountry(e.target.value)}>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label} ({c.code})
              </option>
            ))}
          </select>
        </div>
        <div className="catalog-stats">
          <div className="catalog-stat">
            <span className="catalog-stat-value">{schoolYears.filter((y) => y.isActive).length}</span>
            <span className="catalog-stat-label">سنوات نشطة</span>
          </div>
          <div className="catalog-stat">
            <span className="catalog-stat-value">{types.length}</span>
            <span className="catalog-stat-label">أنواع مدارس</span>
          </div>
          <div className="catalog-stat">
            <span className="catalog-stat-value">{masterSubjects.length}</span>
            <span className="catalog-stat-label">مواد في المملازمة</span>
          </div>
          <div className="catalog-stat">
            <span className="catalog-stat-value">{selectedType?.subjects?.length ?? 0}</span>
            <span className="catalog-stat-label">مرتبطة بالنوع</span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="card panel-card empty-state">
          <p>جاري تحميل كتالوج {countryLabel}…</p>
        </div>
      ) : (
        <>
          <div className="catalog-workspace">
            <section className="card panel-card catalog-pane">
              <div className="section-head">
                <div>
                  <h3 className="panel-title">أنواع المدارس</h3>
                </div>
                <button type="button" className="btn sm" onClick={openCreateType}>
                  + نوع جديد
                </button>
              </div>

              <input
                className="input catalog-search"
                placeholder="بحث في أنواع المدارس…"
                value={typeQuery}
                onChange={(e) => setTypeQuery(e.target.value)}
              />

              <div className="type-list">
                {filteredTypes.map((t) => {
                  const count = t.subjects?.length ?? t.subjectCount ?? 0;
                  const selected = selectedTypeId === t.id;
                  return (
                    <div
                      key={t.id}
                      className={`type-row ${selected ? 'selected' : ''} ${!t.isActive ? 'dim' : ''}`}
                      onClick={() => setSelectedTypeId(t.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedTypeId(t.id);
                        }
                      }}
                    >
                      <div className="type-row-main">
                        <BilingualName ar={t.nameAr} en={t.nameEn} />
                        <div className="type-row-meta">
                          <ActiveBadge active={t.isActive} />
                          <span className="meta-pill">{count} مواد</span>
                          <span className="meta-pill muted">ترتيب {t.sortOrder}</span>
                        </div>
                      </div>
                      <div className="row-actions" onClick={(e) => e.stopPropagation()}>
                        <button type="button" className="btn sm secondary" onClick={() => openEditType(t)}>
                          تعديل
                        </button>
                        <button
                          type="button"
                          className="btn sm danger"
                          disabled={busy}
                          onClick={() => deleteType(t.id)}
                        >
                          حذف
                        </button>
                      </div>
                    </div>
                  );
                })}
                {filteredTypes.length === 0 && (
                  <div className="empty-state compact">
                    <p>{types.length === 0 ? 'لا توجد أنواع بعد لهذه الدولة' : 'لا نتائج مطابقة للبحث'}</p>
                    {types.length === 0 ? (
                      <button type="button" className="btn sm" onClick={openCreateType}>
                        إضافة نوع مدرسة
                      </button>
                    ) : null}
                  </div>
                )}
              </div>
            </section>

            <section className="card panel-card catalog-pane">
              <div className="section-head">
                <div>
                  <h3 className="panel-title">
                    {selectedType ? `مواد — ${selectedType.nameAr}` : 'المواد المرتبطة'}
                  </h3>
                </div>
                <button
                  type="button"
                  className="btn sm"
                  disabled={!selectedType}
                  onClick={openCreateSubject}
                >
                  + مادة جديدة
                </button>
              </div>

              {!selectedType ? (
                <div className="empty-state compact">
                  <p>اختر نوع مدرسة لعرض مواده وإدارتها</p>
                </div>
              ) : (
                <>
                  <div className="table-scroll">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>المادة</th>
                          <th>الترتيب</th>
                          <th>المشاركة</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {(selectedType.subjects || []).map((s) => {
                          const links =
                            masterSubjects.find((m) => m.id === s.id)?.schoolTypeIds?.length ?? 1;
                          return (
                            <tr key={s.id}>
                              <td>
                                <BilingualName ar={s.nameAr} en={s.nameEn} />
                              </td>
                              <td>{s.sortOrder}</td>
                              <td>
                                {links > 1 ? (
                                  <span className="badge confirmed">مشتركة · {links}</span>
                                ) : (
                                  <span className="badge muted-badge">خاصة بهذا النوع</span>
                                )}
                              </td>
                              <td>
                                <div className="row-actions">
                                  <button
                                    type="button"
                                    className="btn sm secondary"
                                    onClick={() => openEditSubject(s)}
                                  >
                                    تعديل
                                  </button>
                                  <button
                                    type="button"
                                    className="btn sm ghost"
                                    disabled={busy}
                                    onClick={() => unlinkSubject(s.id)}
                                  >
                                    فك الربط
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                        {(selectedType.subjects || []).length === 0 && (
                          <tr>
                            <td colSpan={4}>
                              <div className="empty-state compact">
                                <p>لا توجد مواد مرتبطة — أضف مادة أو اربط من المملازمة</p>
                              </div>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="attach-block">
                    <div className="attach-head">
                      <strong>ربط من مملازمة الدولة</strong>
                      <span className="muted">
                        {attachableSubjects.length > 0
                          ? `${attachableSubjects.length} مادة متاحة`
                          : 'جميع المواد مربوطة أو لا توجد مواد نشطة'}
                      </span>
                    </div>
                    {attachableSubjects.length > 0 ? (
                      <div className="chip-row">
                        {attachableSubjects.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            className="chip"
                            disabled={busy}
                            onClick={() => attachSubject(s.id)}
                          >
                            + {s.nameAr}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </>
              )}
            </section>
          </div>

          <section className="card panel-card catalog-library">
            <div className="section-head">
              <div>
                <h3 className="panel-title">مملازمة مواد {countryLabel}</h3>
              </div>
              <div className="section-head-actions">
                <span className="meta-pill">{masterSubjects.length} مادة</span>
                <button type="button" className="btn sm" onClick={openCreateSubject}>
                  + إضافة مادة
                </button>
              </div>
            </div>

            <input
              className="input catalog-search"
              placeholder="بحث بالاسم أو نوع المدرسة…"
              value={libraryQuery}
              onChange={(e) => setLibraryQuery(e.target.value)}
            />

            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>المادة</th>
                    <th>مرتبطة بـ</th>
                    <th>الحالة</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLibrary.map((s) => (
                    <tr key={s.id} className={!s.isActive ? 'row-dim' : undefined}>
                      <td>
                        <BilingualName ar={s.nameAr} en={s.nameEn} />
                      </td>
                      <td>
                        <div className="link-chips">
                          {(s.schoolTypes || []).length > 0 ? (
                            (s.schoolTypes || []).map((t) => (
                              <span key={t.schoolTypeId} className="link-chip">
                                {t.nameAr}
                              </span>
                            ))
                          ) : (
                            <span className="muted">غير مربوطة</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <ActiveBadge active={s.isActive} />
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn sm secondary"
                            onClick={() => openEditSubject(s)}
                          >
                            تعديل
                          </button>
                          <button
                            type="button"
                            className="btn sm danger"
                            disabled={busy}
                            onClick={() => deleteSubject(s.id)}
                          >
                            حذف
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredLibrary.length === 0 && (
                    <tr>
                      <td colSpan={4}>
                        <div className="empty-state compact">
                          <p>
                            {masterSubjects.length === 0
                              ? 'مملازمة المواد فارغة لهذه الدولة'
                              : 'لا نتائج مطابقة للبحث'}
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {typeModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => {
            if (!busy) {
              setTypeModalOpen(false);
              resetTypeForm();
            }
          }}
        >
          <div className="modal-card modal-card-sm" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div className="modal-head-row">
                <h3>{editingTypeId ? 'تعديل نوع مدرسة' : 'إضافة نوع مدرسة'}</h3>
                <button
                  type="button"
                  className="modal-close-btn"
                  disabled={busy}
                  aria-label="إغلاق"
                  onClick={() => {
                    if (!busy) {
                      setTypeModalOpen(false);
                      resetTypeForm();
                    }
                  }}
                >
                  ×
                </button>
              </div>
              <div className="modal-head-meta">
                <span className="modal-badge">{countryLabel}</span>
              </div>
            </div>
            <div className="modal-body">
              <div className="field-grid">
                <div className="field">
                  <label>الاسم بالعربية *</label>
                  <input
                    className="input"
                    value={typeForm.nameAr}
                    onChange={(e) => setTypeForm({ ...typeForm, nameAr: e.target.value })}
                    autoFocus
                  />
                </div>
                <div className="field">
                  <label>الاسم بالإنجليزية</label>
                  <input
                    className="input"
                    value={typeForm.nameEn}
                    onChange={(e) => setTypeForm({ ...typeForm, nameEn: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>الترتيب</label>
                  <input
                    className="input"
                    type="number"
                    value={typeForm.sortOrder}
                    onChange={(e) => setTypeForm({ ...typeForm, sortOrder: e.target.value })}
                  />
                </div>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={typeForm.isActive}
                    onChange={(e) => setTypeForm({ ...typeForm, isActive: e.target.checked })}
                  />
                  نشط (يظهر في التطبيق)
                </label>
              </div>
            </div>
            <div className="modal-actions modal-actions-split">
              <button
                type="button"
                className="btn secondary"
                disabled={busy}
                onClick={() => {
                  setTypeModalOpen(false);
                  resetTypeForm();
                }}
              >
                إلغاء
              </button>
              <button className="btn" disabled={busy} onClick={saveType}>
                {editingTypeId ? 'حفظ' : 'إضافة'}
              </button>
            </div>
          </div>
        </div>
      )}

      {yearModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => {
            if (!busy) setYearModalOpen(false);
          }}
        >
          <div className="modal-card modal-card-sm" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div className="modal-head-row">
                <h3>{editingYearId ? 'تعديل سنة دراسية' : 'إضافة سنة دراسية'}</h3>
                <button
                  type="button"
                  className="modal-close-btn"
                  disabled={busy}
                  aria-label="إغلاق"
                  onClick={() => setYearModalOpen(false)}
                >
                  ×
                </button>
              </div>
              <div className="modal-head-meta"><span className="modal-badge">{countryLabel}</span></div>
            </div>
            <div className="modal-body">
              <div className="field-grid">
                <div className="field">
                  <label>الكود الثابت *</label>
                  <input
                    className="input"
                    dir="ltr"
                    maxLength={16}
                    value={yearForm.code}
                    onChange={(e) => setYearForm({ ...yearForm, code: e.target.value.toUpperCase() })}
                    autoFocus
                  />
                </div>
                <div className="field">
                  <label>الاسم بالعربية *</label>
                  <input
                    className="input"
                    maxLength={120}
                    value={yearForm.nameAr}
                    onChange={(e) => setYearForm({ ...yearForm, nameAr: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>الاسم بالإنجليزية *</label>
                  <input
                    className="input"
                    dir="ltr"
                    maxLength={120}
                    value={yearForm.nameEn}
                    onChange={(e) => setYearForm({ ...yearForm, nameEn: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>المرحلة *</label>
                  <select
                    className="input"
                    value={yearForm.stage}
                    onChange={(e) => setYearForm({
                      ...yearForm,
                      stage: e.target.value as CatalogSchoolYear['stage'],
                    })}
                  >
                    {Object.entries(STAGE_LABEL_AR).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>الترتيب</label>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    max={10000}
                    value={yearForm.sortOrder}
                    onChange={(e) => setYearForm({ ...yearForm, sortOrder: e.target.value })}
                  />
                </div>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={yearForm.isActive}
                    onChange={(e) => setYearForm({ ...yearForm, isActive: e.target.checked })}
                  />
                  نشطة (تظهر في التطبيق)
                </label>
              </div>
            </div>
            <div className="modal-actions modal-actions-split">
              <button type="button" className="btn secondary" disabled={busy} onClick={() => setYearModalOpen(false)}>
                إلغاء
              </button>
              <button type="button" className="btn" disabled={busy} onClick={saveYear}>
                {editingYearId ? 'حفظ التعديلات' : 'إضافة السنة'}
              </button>
            </div>
          </div>
        </div>
      )}

      {subjectModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => {
            if (!busy) {
              setSubjectModalOpen(false);
              resetSubjectForm();
            }
          }}
        >
          <div className="modal-card modal-card-sm" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div className="modal-head-row">
                <h3>{editingSubjectId ? 'تعديل مادة' : 'إضافة مادة'}</h3>
                <button
                  type="button"
                  className="modal-close-btn"
                  disabled={busy}
                  aria-label="إغلاق"
                  onClick={() => {
                    if (!busy) {
                      setSubjectModalOpen(false);
                      resetSubjectForm();
                    }
                  }}
                >
                  ×
                </button>
              </div>
              <div className="modal-head-meta">
                <span className="modal-badge">{countryLabel}</span>
              </div>
            </div>
            <div className="modal-body">
              <div className="field-grid">
                <div className="field">
                  <label>اسم المادة بالعربية *</label>
                  <input
                    className="input"
                    value={subjectForm.nameAr}
                    onChange={(e) => setSubjectForm({ ...subjectForm, nameAr: e.target.value })}
                    autoFocus
                  />
                </div>
                <div className="field">
                  <label>اسم المادة بالإنجليزية</label>
                  <input
                    className="input"
                    value={subjectForm.nameEn}
                    onChange={(e) => setSubjectForm({ ...subjectForm, nameEn: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>الترتيب</label>
                  <input
                    className="input"
                    type="number"
                    value={subjectForm.sortOrder}
                    onChange={(e) => setSubjectForm({ ...subjectForm, sortOrder: e.target.value })}
                  />
                </div>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={subjectForm.isActive}
                    onChange={(e) => setSubjectForm({ ...subjectForm, isActive: e.target.checked })}
                  />
                  نشط
                </label>
              </div>
              <div className="field" style={{ marginTop: 12 }}>
                <label>الربط بأنواع المدارس</label>
                <MultiSelectDropdown
                  options={typeOptions}
                  values={linkTypeIds}
                  onChange={setLinkTypeIds}
                  placeholder="اختر أنواعاً…"
                  emptyHint="أضف نوع مدرسة أولاً"
                  disabled={types.length === 0}
                />
              </div>
            </div>
            <div className="modal-actions modal-actions-split">
              <button
                type="button"
                className="btn secondary"
                disabled={busy}
                onClick={() => {
                  setSubjectModalOpen(false);
                  resetSubjectForm();
                }}
              >
                إلغاء
              </button>
              <div className="modal-actions-primary">
                {editingSubjectId ? (
                  <button
                    type="button"
                    className="btn danger"
                    disabled={busy}
                    onClick={() => deleteSubject(editingSubjectId)}
                  >
                    حذف
                  </button>
                ) : null}
                <button className="btn" disabled={busy} onClick={saveSubject}>
                  {editingSubjectId ? 'حفظ' : 'إضافة'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
