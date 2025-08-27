import { CommonModule } from '@angular/common';
import { Component, Input, TemplateRef } from '@angular/core';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
  imports : [CommonModule]
})
export class HeaderComponent {
  @Input() logoTemplate!: TemplateRef<any>;
  @Input() menuTemplate!: TemplateRef<any>;
  @Input() authTemplate!: TemplateRef<any>;
}
