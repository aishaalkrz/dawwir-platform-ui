import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from "@angular/router";

@Component({
  selector: 'app-home-hero',
  imports: [CommonModule, RouterLink],
  templateUrl: './home-hero.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './home-hero.component.scss',
})
export class HomeHeroComponent {}
