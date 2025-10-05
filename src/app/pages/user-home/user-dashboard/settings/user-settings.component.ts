import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from 'libs/data-access/auth/auth.service';

@Component({
  selector: 'app-user-settings.component',
  imports: [RouterLinkActive ,RouterLink],
  templateUrl: './user-settings.component.html',
  styleUrl: './user-settings.component.scss',
})
export class UserSettingsComponent {


   private route = inject(ActivatedRoute);
  private auth  = inject(AuthService);

  userId = signal<number>(0);

  ngOnInit(): void {
    // حاول إيجاد :id من أي مستوى
    let r: ActivatedRoute | null = this.route;
    while (r) {
      const val = r.snapshot.paramMap.get('id');
      if (val) {
        this.userId.set(+val);
        return;
      }
      r = r.parent as ActivatedRoute | null;
    }
    // fallback
    this.userId.set(this.auth.getUserId() ?? 0);
  }
}
