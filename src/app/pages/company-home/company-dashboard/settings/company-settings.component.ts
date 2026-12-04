import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'app-company-settings.component',
  imports: [IconComponent, CommonModule, RouterLink],
  templateUrl: './company-settings.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './company-settings.component.scss',
})
export class CompanySettingsComponent implements OnInit {
  private route = inject(ActivatedRoute);

  companyId = signal<number>(0);

  ngOnInit(): void {
    let r: ActivatedRoute | null = this.route;
    while (r) {
      const val = r.snapshot.paramMap.get('id');
      if (val) {
        this.companyId.set(+val);
        break;
      }
      r = r.parent;
    }
  }
}
