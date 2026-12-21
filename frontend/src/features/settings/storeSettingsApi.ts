import { api } from '../../store/api';
import { saveStoreSettings, type StoreSettings } from './storeSettings';

export const storeSettingsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getStoreSettings: builder.query<StoreSettings, void>({
      query: () => '/store-settings',
      providesTags: ['StoreSettings'],
      async onQueryStarted(_, { queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          saveStoreSettings(data);
        } catch {
          // Keep cached localStorage fallback if offline
        }
      },
    }),
    updateStoreSettings: builder.mutation<StoreSettings, StoreSettings>({
      query: (body) => ({
        url: '/store-settings',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['StoreSettings'],
      async onQueryStarted(_, { queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          saveStoreSettings(data);
        } catch {
          // Ignore on error
        }
      },
    }),
  }),
});

export const { useGetStoreSettingsQuery, useUpdateStoreSettingsMutation } = storeSettingsApi;
