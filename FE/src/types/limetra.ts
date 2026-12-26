export type ContractStatus =
  | "INVITED"
  | "NEGOTIATING"
  | "PENDING_APPROVAL"
  | "AGREED"
  | "ESCALATED"
  | "REJECTED";

export interface BrandNegotiationSession {
  id: string;
  creatorHandle: string;
  status: string;
  currentOfferAmount: number;
  creatorAskedAmount: number;
}