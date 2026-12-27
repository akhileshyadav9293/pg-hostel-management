import { Eye, FileText, Trash2, UploadCloud } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { CommonModal } from '@/components/common/CommonModal';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

import { readFile } from '../../services/residentService';
import { useResidentStore } from '../../store/residentStore';
import { formatResidentDate } from '../../utils/residentHelpers';

export function ResidentDocuments({ resident }) {
  const add = useResidentStore((state) => state.addResidentDocument);
  const remove = useResidentStore((state) => state.deleteResidentDocument);
  const [selected, setSelected] = useState(null);
  const upload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return toast.error('Choose a PDF, JPG, PNG or WebP file.');
    if (file.size > 1024 * 1024) return toast.error('Document must be 1 MB or smaller for local browser storage.');
    try {
      const url = await readFile(file);
      const result = add(resident.id, { name: file.name, type: file.type, category: 'Other', size: file.size, url, demo: false });
      if (!result.ok) return toast.error(result.error);
      toast.success('Document metadata saved');
    } catch (error) { toast.error(error.message); }
  };
  return <div className="space-y-5"><Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-semibold">Resident Documents</h2><p className="text-xs text-muted-foreground">Temporary browser previews; actual files are not uploaded.</p></div><Button asChild variant="secondary"><label><UploadCloud />Upload document<input accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" onChange={upload} type="file" /></label></Button></Card><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{resident.documents.map((document) => <Card className="p-5" key={document.id}><div className="flex gap-3"><FileText className="mt-0.5 size-5 text-primary" /><div className="min-w-0 flex-1"><h3 className="truncate text-sm font-medium">{document.name}</h3><p className="text-xs text-muted-foreground">{document.category} · {formatResidentDate(document.uploadedAt?.slice(0, 10))}</p></div></div><div className="mt-4 flex gap-2"><Button className="flex-1" onClick={() => setSelected(document)} size="sm" variant="secondary"><Eye />Preview</Button><Button aria-label={`Delete ${document.name}`} onClick={() => { const result = remove(resident.id, document.id); toast[result.ok ? 'success' : 'error'](result.ok ? 'Document removed' : result.error); }} size="icon" variant="ghost"><Trash2 /></Button></div></Card>)}{!resident.documents.length ? <Card className="sm:col-span-3"><EmptyState description="No resident documents have been added." title="No documents" /></Card> : null}</div><CommonModal className="max-w-3xl" onOpenChange={(open) => !open && setSelected(null)} open={Boolean(selected)} title={selected?.name ?? 'Document'}>{selected?.url ? selected.type?.startsWith('image/') ? <img alt={selected.name} className="max-h-[70vh] w-full object-contain" src={selected.url} /> : <iframe className="h-[70vh] w-full" src={selected.url} title={selected.name} /> : <EmptyState description="This is demo metadata. Upload a local file to preview it." title="Preview unavailable after refresh" />}</CommonModal></div>;
}
