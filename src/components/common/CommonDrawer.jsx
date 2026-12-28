import { X } from 'lucide-react';

import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/Dialog';

export function CommonDrawer({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="ui-drawer-content bottom-0 left-auto right-0 top-0 h-dvh w-full max-w-md translate-x-0 translate-y-0 rounded-none border-y-0 border-r-0 sm:rounded-l-2xl"
        showCloseButton={false}
      >
        <div className="flex h-full flex-col">
          <div className="flex items-start justify-between border-b border-border pb-5">
            <div>
              <DialogTitle className="text-lg font-semibold">{title}</DialogTitle>
              {description ? (
                <DialogDescription className="mt-1 text-sm text-muted-foreground">
                  {description}
                </DialogDescription>
              ) : null}
            </div>
            <button
              aria-label="Close drawer"
              className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
              onClick={() => onOpenChange(false)}
              type="button"
            >
              <X className="size-4" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto py-5">{children}</div>
          {footer ? <div className="border-t border-border pt-5">{footer}</div> : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
