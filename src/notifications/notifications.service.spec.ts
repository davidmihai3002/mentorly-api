import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { IsNull, UpdateResult, type Repository } from 'typeorm';
import { PageQueryDto } from '../common/index.js';
import { Notification } from './entities/index.js';
import { NotificationsService } from './notifications.service.js';

const USER_ID = '6d2f8a4c-1e3b-4c7d-9f5a-2b8e0c4d6a17';
const NOTIFICATION_ID = '9a4c2e6f-3b5d-4f1a-8c7e-1d3f5b7a9c20';
const NOTIFICATION_NOT_FOUND = new NotFoundException('Notification not found.');

const readNotification = {
  id: NOTIFICATION_ID,
  title: 'Your application was accepted',
  body: 'Ana Popescu accepted you into her backend mentorship.',
  linkPath: '/applications/2c4e6a8b-0d1f-4a3c-9e5b-7d9f1b3c5e64',
  createdAt: new Date('2026-12-12T09:30:00.000Z'),
  readAt: new Date('2026-12-12T10:00:00.000Z'),
};

const unreadNotification = {
  id: '7b9d1f3a-5c2e-4a8b-b6d0-8e0a2c4f6b53',
  title: 'Your session starts in one hour',
  body: null,
  linkPath: null,
  createdAt: new Date('2026-12-11T15:00:00.000Z'),
  readAt: null,
};

const toStoredNotification = (notificationItem: object): Notification =>
  Object.assign(new Notification(), { ...notificationItem, userId: USER_ID });

const buildUpdateResult = (affected: number): UpdateResult =>
  Object.assign(new UpdateResult(), { raw: [], affected, generatedMaps: [] });

describe('NotificationsService', () => {
  const notificationsRepository = {
    find: vi.fn<Repository<Notification>['find']>(),
    countBy: vi.fn<Repository<Notification>['countBy']>(),
    update: vi.fn<Repository<Notification>['update']>(),
  };
  let notificationsService: NotificationsService;

  const getOnlyUpdate = (): { criteria: unknown; readAtSql: unknown } => {
    expect(notificationsRepository.update).toHaveBeenCalledOnce();
    const [criteria, { readAt }] = notificationsRepository.update.mock.calls[0];
    const readAtSql = typeof readAt === 'function' ? readAt() : readAt;
    return { criteria, readAtSql };
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    const testingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        {
          provide: getRepositoryToken(Notification),
          useValue: notificationsRepository,
        },
      ],
    }).compile();

    notificationsService = testingModule.get(NotificationsService);
  });

  describe('findNotifications', () => {
    it('returns a page of only the user notifications, newest first then by id, with the total count', async () => {
      const thirdPage = Object.assign(new PageQueryDto(), {
        page: 3,
        pageSize: 2,
      });
      notificationsRepository.find.mockResolvedValueOnce([
        toStoredNotification(readNotification),
        toStoredNotification(unreadNotification),
      ]);
      notificationsRepository.countBy.mockResolvedValueOnce(7);

      const notificationsPage = await notificationsService.findNotifications(
        USER_ID,
        thirdPage,
      );

      expect(notificationsPage).toStrictEqual({
        items: [readNotification, unreadNotification],
        page: 3,
        pageSize: 2,
        total: 7,
      });
      expect(notificationsRepository.find).toHaveBeenCalledExactlyOnceWith({
        where: { userId: USER_ID },
        order: { createdAt: 'DESC', id: 'ASC' },
        skip: 4,
        take: 2,
      });
      expect(notificationsRepository.countBy).toHaveBeenCalledExactlyOnceWith({
        userId: USER_ID,
      });
    });
  });

  describe('countUnread', () => {
    it('counts only the user notifications that have no read time', async () => {
      notificationsRepository.countBy.mockResolvedValueOnce(3);

      await expect(
        notificationsService.countUnread(USER_ID),
      ).resolves.toStrictEqual({ unreadCount: 3 });
      expect(notificationsRepository.countBy).toHaveBeenCalledExactlyOnceWith({
        userId: USER_ID,
        readAt: IsNull(),
      });
    });
  });

  describe('markAsRead', () => {
    it('marks a notification of the user as read with one update filtered by its id and the user id that keeps the first read time', async () => {
      notificationsRepository.update.mockResolvedValueOnce(
        buildUpdateResult(1),
      );

      await expect(
        notificationsService.markAsRead(USER_ID, NOTIFICATION_ID),
      ).resolves.toBeUndefined();

      const { criteria, readAtSql } = getOnlyUpdate();
      expect(criteria).toStrictEqual({ id: NOTIFICATION_ID, userId: USER_ID });
      expect(readAtSql).toBe('COALESCE(read_at, now())');
    });

    it("rejects marking a notification that is not the user's or does not exist as read", async () => {
      notificationsRepository.update.mockResolvedValueOnce(
        buildUpdateResult(0),
      );

      await expect(
        notificationsService.markAsRead(USER_ID, NOTIFICATION_ID),
      ).rejects.toThrow(NOTIFICATION_NOT_FOUND);
    });
  });

  describe('markAllAsRead', () => {
    it('marks only the unread notifications of the user as read at the current time', async () => {
      notificationsRepository.update.mockResolvedValueOnce(
        buildUpdateResult(2),
      );

      await expect(
        notificationsService.markAllAsRead(USER_ID),
      ).resolves.toBeUndefined();

      const { criteria, readAtSql } = getOnlyUpdate();
      expect(criteria).toStrictEqual({ userId: USER_ID, readAt: IsNull() });
      expect(readAtSql).toBe('now()');
    });

    it('succeeds when the user has no unread notifications', async () => {
      notificationsRepository.update.mockResolvedValueOnce(
        buildUpdateResult(0),
      );

      await expect(
        notificationsService.markAllAsRead(USER_ID),
      ).resolves.toBeUndefined();
    });
  });
});
