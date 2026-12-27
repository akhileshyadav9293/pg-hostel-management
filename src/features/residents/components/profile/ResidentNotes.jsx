import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';

import { useResidentStore } from '../../store/residentStore';
import { NOTE_CATEGORIES } from '../../utils/residentConstants';
import { formatResidentDate } from '../../utils/residentHelpers';

export function ResidentNotes({ resident }) {
  const add = useResidentStore((state) => state.addResidentNote);
  const update = useResidentStore((state) => state.updateResidentNote);
  const remove = useResidentStore((state) => state.deleteResidentNote);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: '', text: '', category: 'General' });
  const open = (note = null) => { setEditing(note ?? 'new'); setForm(note ? { title: note.title, text: note.text, category: note.category } : { title: '', text: '', category: 'General' }); };
  const save = () => {
    const result = editing === 'new' ? add(resident.id, form) : update(resident.id, editing.id, form);
    if (!result.ok) return toast.error(result.error);
    toast.success(editing === 'new' ? 'Note added' : 'Note updated');
    setEditing(null);
  };
  return <div className="space-y-5"><div className="flex justify-end"><Button onClick={() => open()}><Plus />Add Note</Button></div><div className="grid gap-4 lg:grid-cols-2">{resident.notes.map((note) => <Card className="p-5" key={note.id}><div className="flex items-start justify-between gap-3"><div><span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-medium text-primary">{note.category}</span><h3 className="mt-3 font-semibold">{note.title}</h3></div><div className="flex"><Button aria-label={`Edit ${note.title}`} onClick={() => open(note)} size="icon" variant="ghost"><Pencil /></Button><Button aria-label={`Delete ${note.title}`} onClick={() => { const result = remove(resident.id, note.id); toast[result.ok ? 'success' : 'error'](result.ok ? 'Note removed' : result.error); }} size="icon" variant="ghost"><Trash2 /></Button></div></div><p className="mt-3 text-sm text-muted-foreground">{note.text}</p><p className="mt-4 text-[11px] text-muted-foreground">{note.createdBy} · {formatResidentDate(note.createdAt?.slice(0, 10))}</p></Card>)}</div><Dialog open={Boolean(editing)} onOpenChange={(value) => !value && setEditing(null)}><DialogContent><DialogTitle className="text-lg font-semibold">{editing === 'new' ? 'Add Internal Note' : 'Edit Internal Note'}</DialogTitle><DialogDescription className="mt-1 text-sm text-muted-foreground">Internal notes are not part of resident-facing profile data.</DialogDescription><div className="mt-5 space-y-4"><Input aria-label="Note title" onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))} placeholder="Note title" value={form.title} /><Select aria-label="Note category" onChange={(event) => setForm((value) => ({ ...value, category: event.target.value }))} value={form.category}>{NOTE_CATEGORIES.map((category) => <option key={category}>{category}</option>)}</Select><Textarea aria-label="Note description" onChange={(event) => setForm((value) => ({ ...value, text: event.target.value }))} placeholder="Description" value={form.text} /></div><div className="mt-5 flex justify-end gap-2"><Button onClick={() => setEditing(null)} variant="secondary">Cancel</Button><Button onClick={save}>Save Note</Button></div></DialogContent></Dialog></div>;
}
