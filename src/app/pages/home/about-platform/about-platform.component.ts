import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-about-platform',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './about-platform.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./about-platform.component.scss']
})
export class AboutPlatformComponent {}
