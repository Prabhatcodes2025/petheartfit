import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Plus, Search, X, Upload, Pencil, Trash2, Copy } from 'lucide-react';
import { definitions, Field, schemaFor } from '../../shared/cms';
import { CmsSaveError, deleteRecord, listRecords, Row, saveRecord, uploadMedia } from '../lib/cms';
import { RichTextEditor } from '../components/RichTextEditor';
import { calculatedPriceFields, draftOf, valuesOf } from '../lib/cms-form';
import { isAdminSeoVisible } from '../lib/admin-seo';
import { isFallbackSeoRow, reconcileAdminSeoRows, seoRouteInfo } from '../lib/seo-registry';
const altPlaceholder = 'Describe this image for accessibility and SEO';
const altHelp = 'Describe what is visible in the image naturally. Avoid keyword stuffing.';
const seoPageNames = new Proxy({} as Record<string, string>, { get: (_target, path) => seoRouteInfo(String(path)).name });
function validationMessage(field: Field | undefined, message: string) { if (message === 'Required' || message.includes('at least 1 character'))
    return `${field?.label || 'This field'} is required.`; if (message.includes('less than or equal to'))
    return `${field?.label || 'This field'} exceeds the allowed length.`; return `${field?.label || 'This field'}: ${message}`; }
export function CmsPage({ type }: {
    type: string;
}) {
    const { search } = useLocation();
    const requested = type === 'seo' ? new URLSearchParams(search).get('path') || '' : '';
    const def = definitions[type];
    const [rows, setRows] = useState<Row[]>([]), [loading, setLoading] = useState(true), [query, setQuery] = useState(''), [filter, setFilter] = useState('all'), [page, setPage] = useState(1), [editing, setEditing] = useState<Row | null | undefined>(), [draft, setDraft] = useState<Record<string, unknown>>({}), [saving, setSaving] = useState(false), [notice, setNotice] = useState(''), [error, setError] = useState(''), [fieldErrors, setFieldErrors] = useState<Record<string, string>>({}), [confirm, setConfirm] = useState<Row | null>(null);
    const editor = useRef<HTMLFormElement>(null);
    async function reload() { setLoading(true); setError(''); try {
        const records = await listRecords(type);
        setRows(type === 'seo' ? reconcileAdminSeoRows(records.filter(isAdminSeoVisible)) : records);
    }
    catch {
        setError('Unable to load data. Please try again.');
    }
    finally {
        setLoading(false);
    } }
    useEffect(() => { setQuery(''); setFilter('all'); setPage(1); setEditing(undefined); void reload(); }, [type, requested]);
    useEffect(() => { if (editing === undefined && !confirm)
        return; const previous = document.body.style.overflow; document.body.style.overflow = 'hidden'; const prior = document.activeElement as HTMLElement; const timer = setTimeout(() => editor.current?.querySelector<HTMLElement>('button,input')?.focus(), 20); function key(e: KeyboardEvent) { if (e.key === 'Escape') {
        setEditing(undefined);
        setConfirm(null);
    } if (e.key === 'Tab') {
        const dialog = document.querySelector('.cms-modal [role="dialog"]');
        const items = [...(dialog?.querySelectorAll<HTMLElement>('button:not([disabled]),input,textarea,select,a') || [])].filter(x => x.getClientRects().length);
        const first = items[0], last = items.at(-1);
        if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last?.focus();
        }
        else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first?.focus();
        }
    } } document.addEventListener('keydown', key); return () => { clearTimeout(timer); document.body.style.overflow = previous; document.removeEventListener('keydown', key); prior?.focus(); }; }, [editing, confirm]);
    const filtered = useMemo(() => rows.filter(r => { const info = seoRouteInfo(String(r.page_key || '')); const status = type === 'seo' ? (isFallbackSeoRow(r) ? 'fallback' : 'custom') : String(r.status ?? (r.active ? 'active' : 'inactive')); const haystack = type === 'seo' ? `${info.name} ${info.path} ${info.pageType}` : JSON.stringify(r); return (!requested || r.page_key === requested) && (filter === 'all' || status === filter) && haystack.toLowerCase().includes(query.toLowerCase()); }), [rows, query, filter, requested, type]);
    const pages = Math.max(1, Math.ceil(filtered.length / 10));
    const visible = filtered.slice((Math.min(page, pages) - 1) * 10, Math.min(page, pages) * 10);
    function edit(row: Row | null) { setEditing(row); const normalized = row && type === 'settings' ? { ...row, ...(row.social_links as object || {}) } : row; const values = draftOf(normalized, def.fields); if (requested)
        values.page_key = requested; setDraft(type === 'services' || type === 'programs' ? { ...values, ...calculatedPriceFields(values) } : values); setError(''); setFieldErrors({}); }
    function change(key: string, value: unknown) { setDraft(current => { const next = { ...current, [key]: value }; return (type === 'services' || type === 'programs') && (key === 'price_from' || key === 'sale_price') ? { ...next, ...calculatedPriceFields(next) } : next; }); setFieldErrors(current => { if (!current[key])
        return current; const next = { ...current }; delete next[key]; return next; }); }
    function focusField(field?: string) { requestAnimationFrame(() => { const target = field ? editor.current?.querySelector<HTMLElement>(`[data-field="${CSS.escape(field)}"] input,[data-field="${CSS.escape(field)}"] textarea,[data-field="${CSS.escape(field)}"] select,[data-field="${CSS.escape(field)}"] [contenteditable="true"]`) : undefined; (target || editor.current?.querySelector<HTMLElement>('[aria-invalid="true"]'))?.focus(); (target || editor.current?.querySelector<HTMLElement>('[aria-invalid="true"]'))?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }); }
    async function submit(e: FormEvent) { e.preventDefault(); if (saving)
        return; setError(''); setFieldErrors({}); const values = valuesOf(type, draft, def.fields), parsed = schemaFor(type).safeParse(values); if (!parsed.success) {
        const next: Record<string, string> = {};
        for (const issue of parsed.error.issues) {
            const key = String(issue.path[0] || '');
            if (key && !next[key])
                next[key] = validationMessage(def.fields.find(f => f.key === key), issue.message);
        }
        setFieldErrors(next);
        setError('Please correct the highlighted fields before saving.');
        focusField(Object.keys(next)[0]);
        return;
    } setSaving(true); try {
        const id = editing && !isFallbackSeoRow(editing) ? editing.id : undefined;
        const result = await saveRecord(type, parsed.data, id);
        setEditing(undefined);
        setNotice(result.publishing === 'started' ? (type === 'settings' ? 'Changes saved. Public settings are live on the next page load; updated SEO HTML is publishing now…' : 'Changes saved. Publishing updated website HTML now…') : result.publishing === 'required' ? 'Changes saved. A deployment is required before crawlers see the updated HTML.' : result.publishing === 'live' ? 'Changes saved. Public settings are live on the next page load; SEO HTML will refresh with the next deployment.' : 'Changes saved successfully.');
        await reload();
    }
    catch (reason) {
        const failure = reason instanceof CmsSaveError ? reason : new CmsSaveError({ message: reason instanceof Error ? reason.message : 'Database update was rejected. Please contact the administrator.' });
        setError(failure.message);
        if (failure.field) {
            setFieldErrors({ [failure.field]: failure.message });
            focusField(failure.field);
        }
    }
    finally {
        setSaving(false);
    } }
    async function remove() { if (!confirm)
        return; if (isFallbackSeoRow(confirm)) {
        setConfirm(null);
        setNotice('Fallback metadata cannot be deleted. Save custom metadata to replace it.');
        return;
    } setSaving(true); try {
        await deleteRecord(type, confirm.id);
        setConfirm(null);
        setNotice('Record deleted.');
        await reload();
    }
    catch (e) {
        setError(e instanceof Error ? e.message : 'Delete failed');
    }
    finally {
        setSaving(false);
    } }
    async function upload(files: FileList | null, key?: string) { if (!files)
        return; setSaving(true); setError(''); try {
        for (const file of Array.from(files)) {
            const url = await uploadMedia(file);
            if (key) {
                setDraft(d => ({ ...d, [key]: url }));
                break;
            }
            const altText = file.type.startsWith('image/') ? (window.prompt(`Image Alt Text — ${file.name}\n${altHelp}`, '') || '') : '';
            await saveRecord('gallery', { title: file.name, image_url: url, alt_text: altText, media_type: file.type.startsWith('video') ? 'video' : 'image', active: true, sort_order: rows.length });
        }
        if (!key) {
            setNotice('Media uploaded.');
            await reload();
        }
    }
    catch (e) {
        setError(e instanceof Error ? e.message : 'Upload failed');
    }
    finally {
        setSaving(false);
    } }
    const pagePath = type === 'blog' ? '/blog' : type === 'testimonials' ? '/testimonials' : '';
    return <main className="admin-page"><nav className="cms-breadcrumb"><Link to="/admin">Dashboard</Link> / {def.label}</nav><div className="admin-title"><div><p className="eyebrow">Pawrexio operations</p><h1>{def.label}</h1><p>Manage published content and incoming enquiries.</p></div><div className="admin-title-actions">{pagePath && <Link className="button button-outline" to={`/admin/seo?path=${encodeURIComponent(pagePath)}`}>Page content &amp; SEO</Link>}{type !== 'enquiries' && type !== 'settings' && (!requested || (!loading && !rows.some(row => row.page_key === requested))) && <button className="button" onClick={() => edit(null)}><Plus />Add {type === 'blog' ? 'post' : 'item'}</button>}</div></div>{notice && <div className="cms-notice" role="status">{notice}<button aria-label="Dismiss notification" onClick={() => setNotice('')}><X /></button></div>}{error && <p className="form-error" role="alert">{error}</p>}<section className="admin-card"><div className="toolbar"><label><Search /><input aria-label="Search records" placeholder="Search name, service, phone, city…" value={query} onChange={e => { setQuery(e.target.value); setPage(1); }}/></label><select aria-label="Filter status" value={filter} onChange={e => { setFilter(e.target.value); setPage(1); }}><option value="all">All statuses</option>{[...new Set(rows.map(r => String(r.status ?? (r.active ? 'active' : 'inactive'))))].map(s => <option key={s}>{s}</option>)}</select>{type === 'gallery' && <label className="cms-upload"><Upload />Batch upload<input type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4" disabled={saving} onChange={e => void upload(e.target.files)}/></label>}</div>{loading ? <p className="cms-empty" role="status">Loading records…</p> : !filtered.length ? <div className="cms-empty"><h3>No records found</h3><p>{query ? 'Try a different search.' : type === 'enquiries' ? 'No enquiries found.' : 'Add content to start publishing.'}</p></div> : <div className="table-wrap"><table><thead><tr><th>{type === 'enquiries' ? 'Contact' : 'Content'}</th><th>{type === 'enquiries' ? 'Service / Source' : 'Category / Path'}</th><th>{type === 'enquiries' ? 'City / Follow-up' : 'Status'}</th><th>Actions</th></tr></thead><tbody>{visible.map(r => { const pageKey = String(r.page_key || ''); const displayName = type === 'seo' ? (seoPageNames[pageKey] || pageKey) : String(r.title || r.city || r.customer_name || r.full_name || r.page_key || r.site_title || r.id); return <tr key={r.id}><td><strong>{displayName}</strong><small>{String(type === 'enquiries' ? r.phone || '' : type === 'seo' ? pageKey : r.slug || '')}</small>{type === 'enquiries' && <small>{String(r.email || '')}</small>}</td><td>{String(r.category || r.service_slug || r.page_key || '—')}{type === 'enquiries' && <small>{String(r.source || 'website')} · {String(r.originating_page || '/')}</small>}</td><td><span className="status published">{String(r.status ?? (r.active ? 'active' : '—'))}</span>{type === 'enquiries' && <><small>{String(r.city || '')}</small><small>{String(r.follow_up_at || 'No follow-up scheduled')}</small><small>{String(r.created_at || '')}</small></>}</td><td><div className="cms-row-actions"><button onClick={() => edit(r)} aria-label={`Edit ${displayName}`}><Pencil /></button>{type !== 'enquiries' && type !== 'settings' && !requested && <button aria-label="Duplicate record" onClick={() => { edit(null); setDraft({ ...draftOf(r, def.fields), slug: String(r.slug || 'copy') + '-copy', status: 'draft', active: false }); }}><Copy /></button>}{type !== 'settings' && <button aria-label="Delete record" onClick={() => setConfirm(r)}><Trash2 /></button>}</div></td></tr>; })}</tbody></table></div>}<div className="cms-pagination"><button disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button><span>Page {Math.min(page, pages)} of {pages} · {filtered.length} records</span><button disabled={page >= pages} onClick={() => setPage(p => p + 1)}>Next</button></div></section>
 {editing !== undefined && <div className="cms-modal"><form ref={editor} noValidate role="dialog" aria-modal="true" aria-labelledby="cms-title" onSubmit={submit}><div className="cms-editor-head"><h2 id="cms-title">{editing ? 'Edit' : 'Add'} {def.label}</h2><button type="button" aria-label="Close editor" onClick={() => setEditing(undefined)}><X /></button></div><div className="cms-fields">{def.fields.map(f => {
                if (f.key === 'alt_text')
                    return null;
                const hasAlt = f.type === 'image' && ['image_url', 'featured_image_url'].includes(f.key) && def.fields.some(item => item.key === 'alt_text');
                const wide = ['content', 'textarea', 'list', 'alt-map', 'navigation'].includes(f.type || ''), invalid = Boolean(fieldErrors[f.key]), rich = (type === 'blog' && f.key === 'content') || f.type === 'content';
                if (rich)
                    return <div key={f.key} data-field={f.key} className={`cms-field wide ${invalid ? 'cms-field-invalid' : ''}`}><span>{f.label}{f.required ? ' *' : ''}</span><RichTextEditor label={f.label} required={f.required} value={String(draft[f.key] || '')} onChange={value => change(f.key, value)}/>{fieldErrors[f.key] && <small className="cms-field-error" role="alert">{fieldErrors[f.key]}</small>}</div>;
                return <label key={f.key} data-field={f.key} className={`${wide ? 'wide ' : ''}${invalid ? 'cms-field-invalid' : ''}`}>{f.label}{f.required ? ' *' : ''}{f.type === 'select' ? <select aria-invalid={invalid} value={String(draft[f.key] || '')} onChange={e => change(f.key, e.target.value)}>{f.options?.map(o => <option key={o}>{o}</option>)}</select> : f.type === 'boolean' ? <input aria-invalid={invalid} type="checkbox" checked={Boolean(draft[f.key])} onChange={e => change(f.key, e.target.checked)}/> : ['textarea', 'list', 'alt-map', 'navigation'].includes(f.type || '') ? <><textarea aria-invalid={invalid} rows={['alt-map', 'navigation'].includes(f.type || '') ? 8 : 4} placeholder={f.type === 'alt-map' ? '/assets/image.jpg | A dog practising a calm sit' : f.type === 'navigation' ? 'Home | / | 10 | yes\nOur Services | # | 20 | yes\nDog Training | /services/dog-training | 10 | yes | Our Services' : undefined} value={String(draft[f.key] || '')} onChange={e => change(f.key, e.target.value)}/>{f.type === 'alt-map' && <small>{altHelp} Enter one image path and description per line, separated by |.</small>}{f.type === 'navigation' && <small>One item per line: Label | URL | Order | Visible (yes/no) | Parent label (optional). Use a parent to create a dropdown.</small>}</> : <input aria-invalid={invalid} type={f.type === 'number' ? 'number' : f.type === 'datetime-local' ? 'datetime-local' : 'text'} min={f.type === 'number' ? 0 : undefined} max={f.key === 'rating' ? 5 : undefined} step={f.type === 'number' ? 'any' : undefined} readOnly={(f.key === 'page_key' && Boolean(requested)) || (type === 'services' || type === 'programs') && (f.key === 'savings' || f.key === 'discount_label')} value={String(draft[f.key] ?? '')} onChange={e => change(f.key, e.target.value)}/>} {fieldErrors[f.key] && <small className="cms-field-error" role="alert">{fieldErrors[f.key]}</small>}{f.type === 'image' && <><input aria-label={`Upload ${f.label}`} type="file" accept="image/jpeg,image/png,image/webp,video/mp4" onChange={e => void upload(e.target.files, f.key)} disabled={saving}/>{!!draft[f.key] && (/^https?:\/\//.test(String(draft[f.key])) || String(draft[f.key]).startsWith('/assets/')) && (String(draft[f.key]).endsWith('.mp4') ? <video controls preload="none" src={String(draft[f.key])}/> : <img src={String(draft[f.key])} alt="Media preview"/>)}{hasAlt && <span data-field="alt_text" className={`cms-image-alt ${fieldErrors.alt_text ? 'cms-field-invalid' : ''}`}><b>Image Alt Text</b><input aria-label="Image Alt Text" aria-invalid={Boolean(fieldErrors.alt_text)} placeholder={altPlaceholder} value={String(draft.alt_text || '')} onChange={e => change('alt_text', e.target.value)}/>{fieldErrors.alt_text && <small className="cms-field-error" role="alert">{fieldErrors.alt_text}</small>}<small>{altHelp}</small></span>}</>}</label>;
            })}</div><div className="cms-editor-footer">{error && <div className="cms-save-error" role="alert"><strong>Unable to save</strong><p>{error}</p>{Object.keys(fieldErrors).length > 0 && <small>Affected field: {def.fields.find(f => f.key === Object.keys(fieldErrors)[0])?.label || 'Form field'}</small>}<small>{Object.keys(fieldErrors).length ? 'Correct the highlighted field and try again.' : 'Your entries are unchanged. Please retry.'}</small></div>}<button type="button" className="button button-outline" onClick={() => setEditing(undefined)}>Cancel</button><button className="button" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button></div></form></div>}
 {confirm && <div className="cms-modal"><div className="cms-confirm" role="dialog" aria-modal="true" aria-labelledby="delete-title"><h2 id="delete-title">Delete this record?</h2><p>This removes the record from the database. Uploaded media files are retained.</p>{error && <p role="alert">{error}</p>}<div className="card-actions"><button className="button button-outline" onClick={() => setConfirm(null)}>Cancel</button><button className="button" disabled={saving} onClick={() => void remove()}>Delete record</button></div></div></div>}</main>;
}
