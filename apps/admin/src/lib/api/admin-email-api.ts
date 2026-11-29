import { apiClient } from "./api-client";
import { EmailDeliveryDto, EmailDeliveryStatus } from "@veyora/types";

export interface EmailDeliveryListResponse {
  data: EmailDeliveryDto[];
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
  };
}

export const adminEmailApi = {
  listDeliveries: (params?: {
    page?: number;
    limit?: number;
    status?: EmailDeliveryStatus | "all";
  }) =>
    apiClient.get<EmailDeliveryListResponse>("/admin/email-deliveries", {
      params: {
        page: params?.page ?? 1,
        limit: params?.limit ?? 20,
        status: params?.status && params.status !== "all" ? params.status : undefined,
      },
      preserveEnvelope: true,
    }),

  getDelivery: (id: string) => apiClient.get<EmailDeliveryDto>(`/admin/email-deliveries/${id}`),

  retryDelivery: (id: string) =>
    apiClient.post<EmailDeliveryDto>(`/admin/email-deliveries/${id}/retry`),
};
