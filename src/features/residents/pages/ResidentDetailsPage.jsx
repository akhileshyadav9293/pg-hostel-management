import { Trash2 } from 'lucide-react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useState } from 'react';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { cn } from '@/utils/cn';

import { AssignBedDialog } from '../components/AssignBedDialog';
import { CheckoutDialog } from '../components/CheckoutDialog';
import { ResidentProfileHeader } from '../components/ResidentProfileHeader';
import { ResidentStatusDialog } from '../components/ResidentStatusDialog';
import { AllocationHistory } from '../components/profile/AllocationHistory';
import { ResidentActivityTimeline } from '../components/profile/ResidentActivityTimeline';
import { ResidentAllocation } from '../components/profile/ResidentAllocation';
import { ResidentDocuments } from '../components/profile/ResidentDocuments';
import { ResidentNotes } from '../components/profile/ResidentNotes';
import { ResidentOverview } from '../components/profile/ResidentOverview';
import { ResidentPaymentSummary } from '../components/profile/ResidentPaymentSummary';
import { ResidentPersonalInfo } from '../components/profile/ResidentPersonalInfo';
import { useResidents } from '../hooks/useResidents';
import { useResidentStore } from '../store/residentStore';

const tabs = ['Overview', 'Personal Information', 'Room & Bed Details', 'Documents', 'Payment Summary', 'Allocation History', 'Activity Timeline'];

export function ResidentDetailsPage() {
  const { residentId } = useParams();
  const navigate = useNavigate();
  const deleteResident = useResidentStore((state) => state.deleteResident);
  const { residents, roomDomain } = useResidents();
  const resident = residents.find((item) => item.id === residentId);
  const [tab, setTab] = useState('Overview');
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignMode, setAssignMode] = useState('assign');
  const [statusOpen, setStatusOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState({ title: '', text: '', category: 'General' });
  if (!resident) return <Navigate replace to="/404" />;
  const assignment = roomDomain.allocations.find((item) => item.residentId === resident.id && item.status === 'Active');
  const openAssign = () => { setAssignMode(resident.bedId ? 'change' : 'assign'); setAssignOpen(true); };
  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <ResidentProfileHeader onAddNote={() => setNoteOpen(true)} onAssign={openAssign} onStatus={() => setStatusOpen(true)} resident={resident} roomDomain={roomDomain} />
      <div className="flex justify-end gap-2 print:hidden">
        {assignment ? <Button onClick={() => setCheckoutOpen(true)} variant="secondary">Check Out Resident</Button> : null}
        <Button onClick={() => setDeleteOpen(true)} variant="ghost"><Trash2 />Delete Resident</Button>
      </div>
      <div aria-label="Resident profile tabs" className="flex overflow-x-auto rounded-xl border border-border bg-card p-1 print:hidden" role="tablist">
        {tabs.map((item) => <button aria-selected={tab === item} className={cn('shrink-0 rounded-lg px-4 py-2.5 text-sm font-medium', tab === item ? 'bg-primary/10 text-primary' : 'text-muted-foreground')} key={item} onClick={() => setTab(item)} role="tab" type="button">{item}</button>)}
      </div>
      <section role="tabpanel">
        {tab === 'Overview' ? <ResidentOverview allocation={assignment} resident={resident} roomDomain={roomDomain} /> : null}
        {tab === 'Personal Information' ? <ResidentPersonalInfo resident={resident} /> : null}
        {tab === 'Room & Bed Details' ? <ResidentAllocation onAssign={() => { setAssignMode('assign'); setAssignOpen(true); }} onChange={() => { setAssignMode('change'); setAssignOpen(true); }} resident={resident} roomDomain={roomDomain} /> : null}
        {tab === 'Documents' ? <ResidentDocuments resident={resident} /> : null}
        {tab === 'Payment Summary' ? <ResidentPaymentSummary resident={resident} /> : null}
        {tab === 'Allocation History' ? <AllocationHistory resident={resident} roomDomain={roomDomain} /> : null}
        {tab === 'Activity Timeline' ? <div className="space-y-5"><ResidentActivityTimeline resident={resident} /><ResidentNotes resident={resident} /></div> : null}
      </section>
      <AssignBedDialog mode={assignMode} onOpenChange={setAssignOpen} open={assignOpen} resident={resident} />
      <ResidentStatusDialog onCheckout={() => setCheckoutOpen(true)} onOpenChange={setStatusOpen} open={statusOpen} resident={resident} />
      <CheckoutDialog onOpenChange={setCheckoutOpen} open={checkoutOpen} resident={resident} />
      <ConfirmDialog
        description="Residents with allocation history cannot be deleted. Their profile is preserved and can be marked inactive or checked out."
        destructive
        onConfirm={() => { const result = deleteResident(resident.id); setDeleteOpen(false); if (result.ok) { toast.success('Resident deleted'); window.setTimeout(() => navigate('/residents'), 0); } else toast.error(result.error); }}
        onOpenChange={setDeleteOpen}
        open={deleteOpen}
        title={`Delete ${resident.fullName}?`}
        confirmLabel="Delete Resident"
      />
      <Dialog open={noteOpen} onOpenChange={setNoteOpen}>
        <DialogContent>
          <DialogTitle className="text-lg font-semibold">Add Internal Note</DialogTitle>
          <DialogDescription className="mt-1 text-sm text-muted-foreground">Private operational context for the property team.</DialogDescription>
          <div className="mt-5 space-y-4">
            <Input aria-label="Note title" onChange={(event) => setNote((value) => ({ ...value, title: event.target.value }))} placeholder="Note title" value={note.title} />
            <Select aria-label="Note category" onChange={(event) => setNote((value) => ({ ...value, category: event.target.value }))} value={note.category}>{['General', 'Payment Related', 'Behaviour', 'Maintenance', 'Important', 'Other'].map((category) => <option key={category}>{category}</option>)}</Select>
            <Textarea aria-label="Note description" onChange={(event) => setNote((value) => ({ ...value, text: event.target.value }))} placeholder="Description" value={note.text} />
          </div>
          <div className="mt-5 flex justify-end gap-2"><Button onClick={() => setNoteOpen(false)} variant="secondary">Cancel</Button><Button onClick={() => { const result = useResidentStore.getState().addResidentNote(resident.id, note); if (!result.ok) return toast.error(result.error); toast.success('Note added'); setNote({ title: '', text: '', category: 'General' }); setNoteOpen(false); }}>Save Note</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
