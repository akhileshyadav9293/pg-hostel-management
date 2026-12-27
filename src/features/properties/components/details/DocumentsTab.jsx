import { Eye, FileCheck2, FileText, Trash2, UploadCloud } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { CommonModal } from '@/components/common/CommonModal';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatDate } from '@/utils/date';

import { DOCUMENT_ACCEPT_TYPES, MAX_DOCUMENT_SIZE } from '../../data/propertyConstants';
import { readFileAsDataUrl } from '../../services/propertyService';
import { usePropertyStore } from '../../store/propertyStore';

function documentCategory(file) {
  if (/agreement/i.test(file.name)) return 'Agreement';
  if (/registration|license/i.test(file.name)) return 'Registration';
  return 'Property Document';
}

export function DocumentsTab({ property }) {
  const addDocument = usePropertyStore((state) => state.addDocument);
  const removeDocument = usePropertyStore((state) => state.removeDocument);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);

  const upload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!DOCUMENT_ACCEPT_TYPES.includes(file.type)) return toast.error('Choose a PDF, JPG, PNG or WebP file.');
    if (file.size > MAX_DOCUMENT_SIZE) return toast.error('The document must be 1 MB or smaller for local browser storage.');
    setBusy(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const document = {
        id: `document-${Date.now()}`,
        name: file.name,
        type: file.type,
        size: file.size,
        category: documentCategory(file),
        uploadedAt: new Date().toISOString(),
        dataUrl,
        demo: false,
      };
      if (!addDocument(property.id, document)) throw new Error('Property not found.');
      toast.success('Document added', { description: file.name });
    } catch (error) {
      toast.error(error.message || 'The document could not be saved.');
    } finally {
      setBusy(false);
    }
  };

  const documents = property.documents ?? [];

  return (
    <>
      <Card className="p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold">Property Documents</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Registration records, agreements and uploaded files. Local browser storage only.</p>
          </div>
          <Button asChild disabled={busy} variant="secondary">
            <label>
              <UploadCloud /> {busy ? 'Reading file…' : 'Upload document'}
              <input
                accept={DOCUMENT_ACCEPT_TYPES.join(',')}
                className="sr-only"
                disabled={busy}
                onChange={upload}
                type="file"
              />
            </label>
          </Button>
        </div>
      </Card>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {documents.map((document) => (
          <Card className="p-5" key={document.id}>
            <div className="flex items-start gap-3">
              <span className="rounded-lg bg-primary/10 p-2.5 text-primary">
                {document.category === 'Agreement' ? <FileCheck2 className="size-5" /> : <FileText className="size-5" />}
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-medium">{document.name}</h3>
                <p className="text-xs text-muted-foreground">{document.category} · {formatDate(document.uploadedAt)}</p>
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <Button className="flex-1" onClick={() => setSelected(document)} size="sm" variant="secondary">
                <Eye /> Preview
              </Button>
              <Button
                aria-label={`Remove ${document.name}`}
                onClick={() => {
                  removeDocument(property.id, document.id);
                  toast.success('Document removed');
                }}
                size="icon"
                variant="ghost"
              >
                <Trash2 />
              </Button>
            </div>
          </Card>
        ))}
        {!documents.length ? (
          <div className="sm:col-span-2 xl:col-span-3">
            <Card><EmptyState description="Upload a PDF or image to start the document library." title="No documents" /></Card>
          </div>
        ) : null}
      </div>

      <CommonModal
        className="max-w-3xl"
        description={selected?.category ?? ''}
        onOpenChange={(open) => !open && setSelected(null)}
        open={Boolean(selected)}
        title={selected?.name ?? 'Document preview'}
      >
        {selected?.dataUrl ? (
          selected.type?.startsWith('image/') ? (
            <img alt={selected.name} className="max-h-[70vh] w-full object-contain" src={selected.dataUrl} />
          ) : (
            <iframe className="h-[70vh] w-full rounded-lg border border-border" src={selected.dataUrl} title={selected.name} />
          )
        ) : (
          <div className="flex min-h-72 flex-col items-center justify-center rounded-lg bg-muted/40 text-center">
            <FileText className="size-10 text-muted-foreground" />
            <p className="mt-4 font-medium">Demo document preview</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {selected?.name} is a sample record. Upload a local PDF or image to preview the actual content.
            </p>
          </div>
        )}
      </CommonModal>
    </>
  );
}
