import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HomeHeroComponent } from '../home-hero/home-hero.component';

@Component({
  selector: 'app-home-page',
  imports: [CommonModule , HomeHeroComponent],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss',
})
export class HomePageComponent {}
