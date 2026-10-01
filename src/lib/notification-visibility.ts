export type NotificationVisibilityRow = {
  id: string;
  read?: boolean;
};

export const filterVisibleNotifications = <T extends NotificationVisibilityRow>(
  notifications: readonly T[],
  dismissedIds: Set<string>,
) => notifications.filter((notification) => !dismissedIds.has(notification.id));
