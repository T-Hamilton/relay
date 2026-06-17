// RTK Query — the data layer against the Django REST system-of-record.
// Demonstrates: cache tags, automatic refetch/invalidation, and an
// optimistic update (see updateTicket.onQueryStarted).
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

import { DJANGO_API } from "@/lib/config";
import type { Comment, Ticket } from "@/lib/types";
import type { RootState } from "./index";

export interface TicketFilters {
  status?: string;
  priority?: string;
  search?: string;
}

export const api = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({
    baseUrl: DJANGO_API,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.token;
      if (token) headers.set("Authorization", `Token ${token}`);
      return headers;
    },
  }),
  tagTypes: ["Ticket"],
  endpoints: (build) => ({
    getTickets: build.query<Ticket[], TicketFilters>({
      query: (filters) => {
        const sp = new URLSearchParams();
        if (filters.status) sp.set("status", filters.status);
        if (filters.priority) sp.set("priority", filters.priority);
        if (filters.search) sp.set("search", filters.search);
        const qs = sp.toString();
        return `tickets/${qs ? `?${qs}` : ""}`;
      },
      providesTags: (result) =>
        result
          ? [
              ...result.map((t) => ({ type: "Ticket" as const, id: t.id })),
              { type: "Ticket" as const, id: "LIST" },
            ]
          : [{ type: "Ticket" as const, id: "LIST" }],
    }),

    getTicket: build.query<Ticket, number>({
      query: (id) => `tickets/${id}/`,
      providesTags: (_r, _e, id) => [{ type: "Ticket", id }],
    }),

    updateTicket: build.mutation<
      Ticket,
      { id: number; patch: Partial<Pick<Ticket, "status" | "priority" | "title" | "description">> }
    >({
      query: ({ id, patch }) => ({
        url: `tickets/${id}/`,
        method: "PATCH",
        body: patch,
      }),
      // Optimistic update: patch the detail cache immediately, roll back on error.
      async onQueryStarted({ id, patch }, { dispatch, queryFulfilled }) {
        const undo = dispatch(
          api.util.updateQueryData("getTicket", id, (draft) => {
            Object.assign(draft, patch);
          })
        );
        try {
          await queryFulfilled;
        } catch {
          undo.undo();
        }
      },
      invalidatesTags: (_r, _e, { id }) => [
        { type: "Ticket", id },
        { type: "Ticket", id: "LIST" },
      ],
    }),

    addComment: build.mutation<Comment, { id: number; body: string }>({
      query: ({ id, body }) => ({
        url: `tickets/${id}/comment/`,
        method: "POST",
        body: { body },
      }),
      invalidatesTags: (_r, _e, { id }) => [{ type: "Ticket", id }],
    }),
  }),
});

export const {
  useGetTicketsQuery,
  useGetTicketQuery,
  useUpdateTicketMutation,
  useAddCommentMutation,
} = api;
