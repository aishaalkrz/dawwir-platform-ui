import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-contact-us',
  imports: [IconComponent, FormsModule],
  templateUrl: './contact-us.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./contact-us.component.scss']
})
export class ContactUsComponent {
  formData = {
    name: '',
    email: '',
    subject: '',
    message: ''
  };

  onSubmit() {
    if (
      this.formData.name &&
      this.formData.email &&
      this.formData.subject &&
      this.formData.message
    ) {
      alert('تم إرسال رسالتك بنجاح!');
      this.formData = { name: '', email: '', subject: '', message: '' };
    } else {
      alert('يرجى ملء جميع الحقول قبل الإرسال.');
    }
  }
}
