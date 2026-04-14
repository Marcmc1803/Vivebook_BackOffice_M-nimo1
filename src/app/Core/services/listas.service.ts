import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ToastService } from '../toast/toast.service';

export interface Lista {
  _id?: string;
  titulo: string;
  elementos: any[];
  etiquetas: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ListasResponse {
  docs: Lista[];
  total: number;
  pages: number;
  page: number;
}

@Injectable({
  providedIn: 'root',
})
export class ListasService {
  private readonly http = inject(HttpClient);
  private readonly toastService = inject(ToastService);
  private readonly apiUrl = environment.apiUrl + '/listas';
  
  readonly listas = signal<Lista[]>([]);

  getListas(page: number = 1, limit: number = 10, search: string = ''): Observable<ListasResponse> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());
    
    if (search) {
      params = params.set('q', search);
    }

    return this.http.get<ListasResponse>(this.apiUrl, { params });
  }

  getListaById(id: string): Observable<Lista> {
    return this.http.get<Lista>(`${this.apiUrl}/${id}`);
  }

  createLista(lista: Lista): Observable<Lista> {
    return this.http.post<Lista>(this.apiUrl, lista);
  }

  updateLista(id: string, lista: Partial<Lista>): Observable<Lista> {
    return this.http.put<Lista>(`${this.apiUrl}/${id}`, lista);
  }

  deleteLista(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}
