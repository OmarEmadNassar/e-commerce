export interface Address {
  _id: string;
  name?: string;
  details: string;
  phone: string;
  city: string;
}

export interface AddressPayload {
  name: string;
  details: string;
  phone: string;
  city: string;
}

export interface AddressListResponse {
  status: string;
  results?: number;
  data: Address[];
}

export interface AddressMutationResponse {
  status: string;
  data: Address;
}
