import { Copy, MoreHorizontal, Pencil, Power, PowerOff, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/DropdownMenu';

export function RecordActions({
  name,
  editPath,
  status,
  onStatus,
  onDuplicate,
  onDelete,
  iconOnly = true,
}) {
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState(false);
  const handleDelete = () => {
    const result = onDelete();
    setConfirm(false);
    if (result?.ok) toast.success(`${name} deleted`);
    else toast.error(`Cannot delete ${name}`, { description: result?.error ?? result?.reason });
  };
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button aria-label={`More actions for ${name}`} size={iconOnly ? 'icon' : 'sm'} variant="secondary">
            {iconOnly ? <MoreHorizontal /> : <>More actions <MoreHorizontal /></>}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={() => navigate(editPath)}><Pencil className="size-4" /> Edit</DropdownMenuItem>
          {onDuplicate ? <DropdownMenuItem onSelect={onDuplicate}><Copy className="size-4" /> Duplicate</DropdownMenuItem> : null}
          {onStatus ? (
            <DropdownMenuItem onSelect={onStatus}>
              {status === 'Active' ? <PowerOff className="size-4" /> : <Power className="size-4" />}
              {status === 'Active' ? 'Deactivate' : 'Activate'}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setConfirm(true)}>
            <Trash2 className="size-4" /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        description={`Delete ${name}? Dependent records are never removed automatically.`}
        destructive
        onConfirm={handleDelete}
        onOpenChange={setConfirm}
        open={confirm}
        title={`Delete ${name}?`}
        confirmLabel="Delete"
      />
    </>
  );
}
