import { AlertTriangle } from 'lucide-react';

import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';

export function ConfirmDialog({
  open,
  onOpenChange,
  title = 'Confirm action',
  description = 'Are you sure you want to continue?',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  destructive = false,
  loading = false,
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <div className="flex items-start gap-4 pr-6">
          <span className="rounded-full bg-amber-50 p-2.5 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300">
            <AlertTriangle className="size-5" />
          </span>
          <div>
            <DialogTitle className="text-lg font-semibold">{title}</DialogTitle>
            <DialogDescription className="mt-2 text-sm leading-6 text-muted-foreground">
              {description}
            </DialogDescription>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button onClick={() => onOpenChange(false)} variant="secondary">
            {cancelLabel}
          </Button>
          <Button
            disabled={loading}
            onClick={onConfirm}
            variant={destructive ? 'destructive' : 'primary'}
          >
            {loading ? 'Please wait...' : confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
