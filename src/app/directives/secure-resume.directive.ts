import { Directive, HostBinding, HostListener, Input, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { NotificationService } from 'libs/shared/ui/notification';

/** Fetch private resumes through the authenticated API; never navigate to a supplied file URL. */
@Directive({ selector: 'a[secureResume]', standalone: true })
export class SecureResumeDirective {
  @Input() secureResume: string | null | undefined;
  @Input() resumeUserId: number | undefined;
  @Input() resumeOrderId: number | undefined;
  @HostBinding('attr.href') href = '#';
  private http = inject(HttpClient);
  private notify = inject(NotificationService);
  private busy = false;

  @HostListener('click', ['$event'])
  download(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (this.busy) return;
    // IDs identify server-side records; the supplied path is only a presence flag.
    const resource = this.resumeOrderId
      ? `application/${this.resumeOrderId}`
      : this.resumeUserId ? `profile/${this.resumeUserId}` : null;
    if (!resource) return;
    this.busy = true;
    this.http.get(`${environment.apiBase}/resumes/${resource}`, { responseType: 'blob' }).subscribe({
      next: blob => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = blob.type === 'application/pdf' ? 'resume.pdf' : 'resume.docx';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        this.busy = false;
      },
      error: err => {
        this.busy = false;
        this.notify.error(err.status === 409
          ? 'يرجى إعادة رفع السيرة الذاتية بصيغة PDF أو DOCX لتأمين الوصول إليها.'
          : 'تعذر تحميل السيرة الذاتية أو لا تملك صلاحية الوصول.');
      }
    });
  }
}
