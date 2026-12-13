import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  CurrentUser,
  JwtAuthGuard,
  type AuthenticatedUser,
} from '../auth/index.js';
import { PageQueryDto } from '../common/index.js';
import type {
  NotificationsResponseDto,
  UnreadNotificationsCountResponseDto,
} from './dto/index.js';
import { NotificationsService } from './notifications.service.js';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  async findNotifications(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Query() query: PageQueryDto,
  ): Promise<NotificationsResponseDto> {
    const notificationsPage = await this.notificationsService.findNotifications(
      currentUser.id,
      query,
    );
    return notificationsPage;
  }

  @Get('unread-count')
  async countUnread(
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<UnreadNotificationsCountResponseDto> {
    const unreadNotificationsCount =
      await this.notificationsService.countUnread(currentUser.id);
    return unreadNotificationsCount;
  }

  @Post('read-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  async markAllAsRead(
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<void> {
    await this.notificationsService.markAllAsRead(currentUser.id);
  }

  @Post(':notificationId/read')
  @HttpCode(HttpStatus.NO_CONTENT)
  async markAsRead(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Param('notificationId', ParseUUIDPipe) notificationId: string,
  ): Promise<void> {
    await this.notificationsService.markAsRead(currentUser.id, notificationId);
  }
}
