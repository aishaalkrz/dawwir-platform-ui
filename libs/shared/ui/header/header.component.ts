import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import { CommonModule } from '@angular/common';
import { Component, Input, TemplateRef, ChangeDetectionStrategy, ViewEncapsulation } from '@angular/core';

@Component({
  selector: 'app-header',
  standalone:true,
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  encapsulation: ViewEncapsulation.None,
  host: { '[class.public-header]': 'publicHeader', '(document:keyup)': 'finishKeyboardActivation()' },
  imports: [IconComponent, CommonModule]
})
export class HeaderComponent {
  @Input() logoTemplate!: TemplateRef<any>;
  @Input() menuTemplate!: TemplateRef<any>;
  @Input() authTemplate!: TemplateRef<any>;

  @Input() publicHeader = false;
  menuOpen = false;
  keyboardDown = false;
  private pendingFocus: HTMLButtonElement | null = null;

  finishKeyboardActivation() {
    this.keyboardDown = false;
    this.pendingFocus?.focus({ preventScroll: true });
    this.pendingFocus = null;
  }

  onMenuClick(event: MouseEvent, toggle: HTMLButtonElement) {
    if (this.publicHeader && (event.target as Element).closest('button, a')) {
      this.closeMenu();
      if (event.detail === 0 && this.keyboardDown) this.pendingFocus = toggle;
      else toggle.focus({ preventScroll: true });
    }
  }

  onEscape(event: Event, toggle: HTMLButtonElement) {
    if (this.publicHeader && this.menuOpen) {
      event.preventDefault();
      this.closeMenu();
      toggle.focus({ preventScroll: true });
    }
  }

  toggleMenu(){
    this.menuOpen=!this.menuOpen;
  }

  closeMenu(){
    this.menuOpen=false;
  }
}

