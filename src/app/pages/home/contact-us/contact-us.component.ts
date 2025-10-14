import { Component} from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-contact-us',
  imports:[FormsModule],
  templateUrl: './contact-us.component.html',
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
      console.log('تم إرسال النموذج بنجاح:', this.formData);
      alert('تم إرسال رسالتك بنجاح!');
      this.formData = { name: '', email: '', subject: '', message: '' };
    } else {
      alert('يرجى ملء جميع الحقول قبل الإرسال.');
    }
  }
}
