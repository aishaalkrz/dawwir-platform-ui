import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import { CommonModule } from '@angular/common';
import { Component, Input, TemplateRef, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-header',
  standalone:true,
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [IconComponent, CommonModule]
})
export class HeaderComponent {
  @Input() logoTemplate!: TemplateRef<any>;
  @Input() menuTemplate!: TemplateRef<any>;
  @Input() authTemplate!: TemplateRef<any>;

  menuOpen = false;

  toggleMenu(){
    this.menuOpen=!this.menuOpen;
  }

  closeMenu(){
    this.menuOpen=false;
  }
}

