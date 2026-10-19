import { api } from '../../store/api';
import type { NotificationDto, NotificationListQuery, NotificationSummaryDto } from './types';
import type { PagedList } from '../orders/types';

export const notificationApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getMyNotifications: builder.query<PagedList<NotificationDto>, NotificationListQuery>({
      query: (params) => ({ url: '/notifications', params }),
      providesTags: ['Notification'],
    }),

    getUnreadCount: builder.query<NotificationSummaryDto, void>({
      query: () => '/notifications/unread-count',
      providesTags: ['Notification'],
    }),

    markAsRead: builder.mutation<void, number>({
      query: (id) => ({ url: `/notifications/${id}/read`, method: 'PATCH' }),
      invalidatesTags: ['Notification'],
    }),

    markAllAsRead: builder.mutation<void, void>({
      query: () => ({ url: '/notifications/read-all', method: 'PATCH' }),
      invalidatesTags: ['Notification'],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetMyNotificationsQuery,
  useGetUnreadCountQuery,
  useMarkAsReadMutation,
  useMarkAllAsReadMutation,
} = notificationApi;
