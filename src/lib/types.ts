export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export interface EventResponse {
  id: number;
  title: string;
  host: string;
  category: string | null;
  thumbnailUrl: string | null;
  description: string | null;
  createdAt: string;
  eventStart: string;
  eventEnd: string | null;
  location: string;
  closestStation: string | null;
  price: number;
  electricityGroup: string | null;
  url: string | null;
}

export interface EventRequestPayload {
  title: string;
  host: string;
  category?: string;
  description?: string;
  eventStart: string;
  eventEnd?: string | null;
  location: string;
  closestStation?: string;
  price: number;
  electricityGroup?: string;
  url?: string;
}

export interface EmbeddingStatusResponse {
  provider: string;
  model: string;
  dimensions: number;
  totalEvents: number;
  withEmbedding: number;
  withoutEmbedding: number;
  byModel: Record<string, number>;
}

export interface EmbeddingRegenerateResponse {
  total: number;
  updated: number;
  failed: number;
}

export type SurveyStatus = "ACTIVE" | "CANCELED" | "EXPIRED";

export interface SurveyOptionDto {
  position: number;
  option: string;
  votesCount: number;
}

export interface SurveyResponseDto {
  id: number;
  title: string;
  question: string;
  startTime: string;
  endTime: string;
  surveyStatus: SurveyStatus | string;
  options: SurveyOptionDto[];
}

export interface MakeSurveyRequestPayload {
  title: string;
  question: string;
  startTime: string;
  endTime: string;
  options: string[];
}

export interface ComplaintDto {
  id: number;
  author: string;
  problem: string;
  photoPath: string | null;
  latitude: number | null;
  longitude: number | null;
  createdAt: string;
}

export const ALERT_TYPES = [
  "AIR",
  "ARTILLERY",
  "URBAN_FIGHTS",
  "CHEMICAL",
  "NUCLEAR",
  "INFO",
  "CUSTOM",
] as const;

export type AlertType = (typeof ALERT_TYPES)[number];

export const ALERT_STATUSES = ["UNKNOWN", "NONE", "YELLOW", "RED"] as const;

export type AlertStatus = (typeof ALERT_STATUSES)[number];

export const FINE_TYPES = [
  "PARKING",
  "TRAFFIC_RULES",
  "PUBLIC_TRANSPORT",
  "OTHER",
] as const;

export type FineType = (typeof FINE_TYPES)[number];

export type FineStatus = "UNPAID" | "PAID" | "CANCELLED";

export interface FineResponse {
  id: string;
  fineNumber: string;
  fineType: FineType;
  licensePlate: string | null;
  status: FineStatus;
  originalAmountKopiyok: number;
  payableAmountKopiyok: number;
  discountActive: boolean;
  discountUntil: string | null;
  violationTitle: string;
  violationDetails: string | null;
  articleCode: string | null;
  location: string | null;
  issuedAt: string;
  dueDate: string | null;
  paidAt: string | null;
}

export interface CreateFineRequestPayload {
  fineNumber: string;
  fineType: FineType;
  licensePlate?: string | null;
  amountKopiyok: number;
  violationTitle: string;
  violationDetails?: string | null;
  articleCode?: string | null;
  location?: string | null;
  issuedAt?: string | null;
  dueDate?: string | null;
  earlyDiscountEnabled?: boolean;
}
