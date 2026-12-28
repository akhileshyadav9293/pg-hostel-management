import { MessageCircle, MessageSquareText } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

function normalizePhone(phone) {
  return String(phone ?? '').replace(/\D/g, '');
}

export function ContactActions({ phone, name, message, compact = false, className }) {
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone) return null;

  const body = message || `Hello${name ? ` ${name}` : ''}`;
  const whatsappUrl = `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(body)}`;
  const smsUrl = `sms:${normalizedPhone}?body=${encodeURIComponent(body)}`;

  return (
    <div className={cn('flex items-center gap-1', className)}>
      <Button
        aria-label={`Message ${name || phone} on WhatsApp`}
        asChild
        className="text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-700 dark:text-emerald-400"
        size={compact ? 'icon' : 'sm'}
        variant="ghost"
      >
        <a href={whatsappUrl} rel="noreferrer" target="_blank">
          <MessageCircle />
          {!compact ? 'WhatsApp' : null}
        </a>
      </Button>
      <Button
        aria-label={`Send SMS to ${name || phone}`}
        asChild
        size={compact ? 'icon' : 'sm'}
        variant="ghost"
      >
        <a href={smsUrl}>
          <MessageSquareText />
          {!compact ? 'Message' : null}
        </a>
      </Button>
    </div>
  );
}
