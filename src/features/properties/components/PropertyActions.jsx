import { Copy, Download, MoreHorizontal, Pencil, Power, PowerOff, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';

import { downloadPropertyCsv } from '../services/propertyService';
import { usePropertyStore } from '../store/propertyStore';

export function PropertyActions({ property, iconOnly = false, afterDelete }) {
  const navigate = useNavigate();
  const duplicateProperty = usePropertyStore((state) => state.duplicateProperty);
  const togglePropertyStatus = usePropertyStore((state) => state.togglePropertyStatus);
  const deleteProperty = usePropertyStore((state) => state.deleteProperty);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const unsafe = property.occupiedBeds > 0 || (property.residents ?? []).some((resident) => resident.status === 'Active');

  const handleDuplicate = () => {
    const copy = duplicateProperty(property.id);
    if (!copy) return toast.error('Property could not be duplicated.');
    toast.success('Property duplicated', { description: `${copy.code} was saved as a draft.` });
    navigate(`/properties/${copy.id}/edit`);
  };

  const handleStatus = () => {
    const updated = togglePropertyStatus(property.id);
    if (updated) toast.success(`Property ${updated.status.toLowerCase()}`);
  };

  const requestDelete = () => setDeleteOpen(true);

  const handleDelete = () => {
    const result = deleteProperty(property.id);
    setDeleteOpen(false);
    if (!result.ok) return toast.error('Property cannot be deleted', { description: result.reason });
    toast.success('Property deleted');
    if (afterDelete) window.setTimeout(afterDelete, 0);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            aria-label={`More actions for ${property.name}`}
            size={iconOnly ? 'icon' : 'sm'}
            variant="secondary"
          >
            {iconOnly ? <MoreHorizontal /> : <>More Actions <MoreHorizontal /></>}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => navigate(`/properties/${property.id}/edit`)}>
            <Pencil className="size-4" /> Edit property
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={handleDuplicate}>
            <Copy className="size-4" /> Duplicate property
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => {
            downloadPropertyCsv(property);
            toast.success('Property details exported');
          }}>
            <Download className="size-4" /> Export details
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={handleStatus}>
            {property.status === 'Active' ? <PowerOff className="size-4" /> : <Power className="size-4" />}
            {property.status === 'Active' ? 'Deactivate property' : 'Activate property'}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onSelect={requestDelete}
          >
            <Trash2 className="size-4" /> Delete property
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        description={
          unsafe
            ? `Deletion is blocked because ${property.name} has ${property.occupiedBeds} occupied beds or active residents. Deactivate the property instead, then clear resident records.`
            : `Permanently delete ${property.name}? This action cannot be undone.`
        }
        destructive={!unsafe}
        confirmLabel={unsafe ? 'Close' : 'Delete property'}
        onConfirm={unsafe ? () => setDeleteOpen(false) : handleDelete}
        onOpenChange={setDeleteOpen}
        open={deleteOpen}
        title={unsafe ? 'Property cannot be safely deleted' : 'Delete this property?'}
      />
    </>
  );
}
