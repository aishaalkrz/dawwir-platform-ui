import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({ providedIn: 'root' })
export class UploadService {
  private http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBase}/uploads`;

  /** ⬆️ رفع ملف واحد (CV) */
  uploadResume(file: File): Observable<{ path: string }> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.http.post<{ path: string }>(`${this.baseUrl}/resume`, form);
  }
}
