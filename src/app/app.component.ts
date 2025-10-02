import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { UserHomeComponent } from './pages/user-home/user-home.component';



@Component({
  imports: [RouterModule, UserHomeComponent],
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  title = 'platform-jobs-ui';
}
