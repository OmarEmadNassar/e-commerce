import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AddressListResponse,
  AddressMutationResponse,
  AddressPayload
} from '../models/address.interface';

@Injectable({
  providedIn: 'root'
})
export class AddressesService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/addresses`;

  getAddresses(): Observable<AddressListResponse> {
    return this.http.get<AddressListResponse>(this.apiUrl);
  }

  addAddress(payload: AddressPayload): Observable<AddressMutationResponse> {
    return this.http.post<AddressMutationResponse>(this.apiUrl, payload);
  }

  updateAddress(addressId: string, payload: AddressPayload): Observable<AddressMutationResponse> {
    return this.http.put<AddressMutationResponse>(`${this.apiUrl}/${addressId}`, payload);
  }

  deleteAddress(addressId: string): Observable<unknown> {
    return this.http.delete(`${this.apiUrl}/${addressId}`);
  }
}