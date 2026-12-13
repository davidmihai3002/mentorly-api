export interface NotificationsResponseDto {
  items: {
    id: string;
    title: string;
    body: string | null;
    linkPath: string | null;
    createdAt: Date;
    readAt: Date | null;
  }[];
  page: number;
  pageSize: number;
  total: number;
}

export interface UnreadNotificationsCountResponseDto {
  unreadCount: number;
}
