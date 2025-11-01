import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

// Create base query with auth headers
const baseQuery = fetchBaseQuery({
  baseUrl: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  prepareHeaders: (headers, { getState }) => {
    const token = getState().auth.userToken;
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

export const apiSlice = createApi({
  baseQuery: async (args, api, extraOptions) => {
    const result = await baseQuery(args, api, extraOptions);
    
    // Handle 401 Unauthorized responses
    if (result.error && result.error.status === 401) {
      // You could add token refresh logic here if needed
      console.log('Unauthorized access - logging out');
      // Dispatch logout action if you have one
      // api.dispatch(logout());
    }
    
    return result;
  },
  tagTypes: ['User', 'File', 'Chart'],
  endpoints: (builder) => ({
    // Files endpoints
    getFiles: builder.query({
      query: () => '/upload',
      providesTags: ['File'],
    }),
    getFile: builder.query({
      query: (id) => `/upload/${id}`,
      providesTags: (result, error, id) => [{ type: 'File', id }],
    }),
    uploadFile: builder.mutation({
      query: (file) => {
        const formData = new FormData();
        formData.append('file', file);
        return {
          url: '/upload',
          method: 'POST',
          body: formData,
        };
      },
      invalidatesTags: ['File'],
    }),

    // Charts endpoints
    getCharts: builder.query({
      query: () => '/charts',
      providesTags: ['Chart'],
    }),
    getChart: builder.query({
      query: (id) => `/charts/${id}`,
      providesTags: (result, error, id) => [{ type: 'Chart', id }],
    }),
    createChart: builder.mutation({
      query: (chartData) => ({
        url: '/charts',
        method: 'POST',
        body: chartData,
      }),
      invalidatesTags: ['Chart'],
    }),
    deleteChart: builder.mutation({
      query: (id) => ({
        url: `/charts/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Chart'],
    }),
  }),
});

// Export hooks for usage in functional components
export const {
  useGetFilesQuery,
  useGetFileQuery,
  useUploadFileMutation,
  useGetChartsQuery,
  useGetChartQuery,
  useCreateChartMutation,
  useDeleteChartMutation,
} = apiSlice;

export default apiSlice;
