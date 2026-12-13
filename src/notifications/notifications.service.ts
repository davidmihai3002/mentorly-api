import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import type { PageQueryDto } from '../common/index.js';
import type {
  NotificationsResponseDto,
  UnreadNotificationsCountResponseDto,
} from './dto/index.js';
import { Notification } from './entities/index.js';

const NOTIFICATION_NOT_FOUND_MESSAGE = 'Notification not found.';
const FIRST_READ_TIME_SQL = 'COALESCE(read_at, now())';
const CURRENT_TIME_SQL = 'now()';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationsRepository: Repository<Notification>,
  ) {}

  async findNotifications(
    userId: string,
    query: PageQueryDto,
  ): Promise<NotificationsResponseDto> {
    const { page, pageSize } = query;
    const skippedNotifications = (page - 1) * pageSize;
    const [notifications, total] = await Promise.all([
      this.notificationsRepository.find({
        where: { userId },
        order: { createdAt: 'DESC', id: 'ASC' },
        skip: skippedNotifications,
        take: pageSize,
      }),
      this.notificationsRepository.countBy({ userId }),
    ]);
    const items = notifications.map(
      ({ id, title, body, linkPath, createdAt, readAt }) => ({
        id,
        title,
        body,
        linkPath,
        createdAt,
        readAt,
      }),
    );
    return { items, page, pageSize, total };
  }

  async countUnread(
    userId: string,
  ): Promise<UnreadNotificationsCountResponseDto> {
    const unreadCount = await this.notificationsRepository.countBy({
      userId,
      readAt: IsNull(),
    });
    return { unreadCount };
  }

  async markAsRead(userId: string, notificationId: string): Promise<void> {
    const updateResult = await this.notificationsRepository.update(
      { id: notificationId, userId },
      { readAt: () => FIRST_READ_TIME_SQL },
    );
    const isNotificationMissing = updateResult.affected === 0;
    if (isNotificationMissing) {
      throw new NotFoundException(NOTIFICATION_NOT_FOUND_MESSAGE);
    }
  }

  async markAllAsRead(userId: string): Promise<void> {
    await this.notificationsRepository.update(
      { userId, readAt: IsNull() },
      { readAt: () => CURRENT_TIME_SQL },
    );
  }
}
