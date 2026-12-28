import { differenceInCalendarDays, parseISO } from 'date-fns';
import {
  BellRing,
  CalendarCheck,
  CircleCheck,
  FileClock,
  Info,
  LogIn,
  LogOut,
  MessageSquareWarning,
  TriangleAlert,
  WalletCards,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { formatDate } from '@/utils/date';

import { AGREEMENT_EXPIRY_DAYS } from '../../constants/dashboardConstants';
import { formatRelative } from '../../utils/formatters';
import { FeedWidget } from './FeedWidget';

const activityIcons = {
  payment: WalletCards,
  checkIn: LogIn,
  checkOut: LogOut,
  booking: CalendarCheck,
};

const notificationStyles = {
  warning: {
    icon: TriangleAlert,
    className: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300',
  },
  success: {
    icon: CircleCheck,
    className: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300',
  },
  info: { icon: Info },
};

export function RecentActivities({ activities, now }) {
  return (
    <FeedWidget
      description="In the selected period"
      emptyDescription="Nothing happened during this period."
      emptyTitle="No activity"
      items={activities.map((activity) => ({
        id: activity.id,
        icon: activityIcons[activity.type] ?? BellRing,
        title: activity.title,
        detail: activity.description,
        meta: formatRelative(activity.timestamp, now),
        timestamp: activity.timestamp,
      }))}
      sortItems
      title="Recent Activities"
    />
  );
}

export function RecentComplaints({ complaints, now }) {
  return (
    <FeedWidget
      description="Raised in the selected period"
      emptyDescription="No complaints were raised during this period."
      emptyTitle="No complaints"
      items={complaints.map((complaint) => ({
        id: complaint.id,
        icon: MessageSquareWarning,
        title: complaint.title,
        detail: `${complaint.property} · Room ${complaint.room} · ${complaint.priority} priority`,
        meta: formatRelative(complaint.createdAt, now),
        aside: <StatusBadge status={complaint.status} />,
      }))}
      title="Recent Complaints"
    />
  );
}

export function AgreementExpiry({ agreements, today }) {
  return (
    <FeedWidget
      description={`Expiring within ${AGREEMENT_EXPIRY_DAYS} days`}
      emptyDescription="No agreements are due for renewal soon."
      emptyTitle="No upcoming expiry"
      items={agreements.map((agreement) => {
        const days = differenceInCalendarDays(parseISO(agreement.expiryDate), parseISO(today));

        return {
          id: agreement.id,
          icon: FileClock,
          title: agreement.residentName,
          detail: `${agreement.property} · Room ${agreement.roomNumber} / ${agreement.bedLabel}`,
          meta: `Expires ${formatDate(agreement.expiryDate)}`,
          aside: (
            <span className="text-xs font-medium text-muted-foreground">
              {days === 0 ? 'Today' : `${days} ${days === 1 ? 'day' : 'days'} left`}
            </span>
          ),
        };
      })}
      title="Upcoming Agreement Expiry"
    />
  );
}

export function SystemNotifications({ notifications, now }) {
  const unread = notifications.filter((notification) => notification.unread).length;

  return (
    <FeedWidget
      action={
        <Button asChild size="sm" variant="ghost">
          <Link to="/notifications">View all</Link>
        </Button>
      }
      description={`${unread} unread`}
      emptyDescription="You are all caught up."
      emptyTitle="No notifications"
      items={notifications.map((notification) => {
        const style = notificationStyles[notification.type] ?? notificationStyles.info;

        return {
          id: notification.id,
          icon: style.icon,
          iconClassName: style.className,
          title: notification.title,
          detail: notification.message,
          meta: formatRelative(notification.timestamp, now),
          aside: notification.unread ? (
            <span className="mt-1.5 block size-2 rounded-full bg-primary">
              <span className="sr-only">Unread</span>
            </span>
          ) : null,
        };
      })}
      title="System Notifications"
    />
  );
}
