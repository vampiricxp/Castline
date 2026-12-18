import { AtSign, CheckCheck, Heart, MessageSquare, Repeat2, Zap } from 'lucide-react';
import { NotificationItem } from '../types';
import { Avatar } from './Avatar';
import { formatTimestamp } from '../utils/format';

interface NotificationsViewProps {
  notifications: NotificationItem[];
  timestampMode: 'relative' | 'exact';
  onMarkAllRead: () => void;
  onClickNotification: (item: NotificationItem) => void;
}

function getIcon(type: NotificationItem['type']) {
  switch (type) {
    case 'dm':
      return <MessageSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" />;
    case 'mention':
    case 'reply':
      return <AtSign className="w-4 h-4 text-blue-600 dark:text-blue-400" />;
    case 'repost':
      return <Repeat2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    case 'event':
      return <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
    default:
      return <Heart className="w-4 h-4 text-rose-600 dark:text-rose-400" />;
  }
}

export function NotificationsView({
  notifications,
  timestampMode,
  onMarkAllRead,
  onClickNotification,
}: NotificationsViewProps) {
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 px-4 sm:px-5 py-3.5 bg-white/90 dark:bg-[#0B0D11]/90 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800/80 flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-[19px] text-zinc-900 dark:text-zinc-100 leading-tight">
            Notifications
          </h1>
          <p className="text-[12.5px] text-zinc-500 dark:text-zinc-400">
            {unreadCount > 0 ? `${unreadCount} unread updates` : 'All caught up'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
          >
            <CheckCheck className="w-4 h-4" />
            Mark all read
          </button>
        )}
      </header>

      {notifications.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <p className="text-[15px] font-medium text-zinc-800 dark:text-zinc-200">No notifications yet</p>
          <p className="mt-1 text-[13.5px] text-zinc-500 dark:text-zinc-400">
            Post on the feed or trigger a story event to see cast reactions, mentions, and urgent DMs here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80">
          {notifications.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onClickNotification(item)}
              className={`w-full text-left px-4 sm:px-5 py-4 flex items-start gap-3 transition-colors hover:bg-zinc-50 dark:hover:bg-white/[0.02] ${
                !item.read ? 'bg-blue-50/50 dark:bg-blue-500/[0.06]' : ''
              }`}
            >
              <div className="mt-2 shrink-0">{getIcon(item.type)}</div>
              <Avatar
                src={item.actorAvatarUrl}
                alt={item.actorName}
                initials={item.actorInitials}
                accent={item.actorAccent}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] leading-snug text-zinc-800 dark:text-zinc-200">
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">{item.actorName}</span>{' '}
                  {item.text}
                </p>
                <div className="mt-1 text-[12px] text-zinc-500 dark:text-zinc-400">
                  @{item.actorHandle} · <span className="font-mono tabular-nums">{formatTimestamp(item.createdAt, timestampMode)}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
