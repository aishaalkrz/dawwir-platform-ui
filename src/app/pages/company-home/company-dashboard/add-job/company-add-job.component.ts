import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators,
  FormArray,
  ReactiveFormsModule,
  FormsModule
} from '@angular/forms';

@Component({
  selector: 'app-company-add-job',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './company-add-job.component.html',
  styleUrls: ['./company-add-job.component.scss']
})
export class CompanyAddJobComponent {
  jobForm: FormGroup;

  countries = ['سوريا', 'تركيا', 'السعودية', 'الإمارات'];
  jobTypes = ['دوام كامل', 'دوام جزئي'];
  jobStatuses = ['مفتوحة','مغلقة'];
  experienceLevels = ['مبتدئ','متوسط','متقدم'];
  educationLevels = ['ثانوي', 'بكالورياس', 'ماجستير', 'دكتوراه'];
  languages = ['الانجليزية', 'العربية', 'الفرنسية','التركية'];
  categories = [
    { id: 1, name: 'تقنية المعلومات' },
  { id: 2, name: 'التصميم والإبداع' },
  { id: 3, name: 'المالية والمحاسبة' },
  { id: 4, name: 'التسويق والمبيعات' },
  { id: 5, name: 'الهندسة والإنشاءات' },
  { id: 6, name: 'الرعاية الصحية' },
  { id: 7, name: 'التعليم والتدريب' },
  { id: 8, name: 'خدمة العملاء والدعم' },
  { id: 9, name: 'إدارة المشاريع' },
  { id: 10, name: 'الموارد البشرية' }
  ];

  constructor(private fb: FormBuilder) {
    this.jobForm = this.fb.group({
      title: ['', Validators.required],
      salaryMin: [''],
      salaryMax: [''],
      jobDeadline: [''],
      languagesRequired: [''],
      locationCity: [''],
      locationState: [''],       // محافظة
      locationCountry: [''],     // الدولة
      isRemote: [false],
      experienceLevel: ['Any'],
      benefits: [''],
      description: ['', Validators.required], // وصف الوظيفة
      jobType: ['', Validators.required],
      jobStatus: ['Open'], // حالة الوظيفة
      educationLevel: ['', Validators.required],
      categoryId: [[]],          // قائمة أرقام الكاتيجوري
      skills: this.fb.array([])  // قائمة مهارات
    });
  }

  get skills(): FormArray {
    return this.jobForm.get('skills') as FormArray;
  }

  addSkill() {
    this.skills.push(this.fb.group({ skillName: [''] }));
  }

  removeSkill(index: number) {
    this.skills.removeAt(index);
  }

  submitForm() {
    if (this.jobForm.valid) {
      const formData = this.jobForm.value;

      // تعديل skills لتصبح array من النصوص فقط أو DTO
      formData.skills = formData.skills.map((s: any) => ({
        skillName: s.skillName
      }));

      console.log('Job Data to API:', formData);
      // هنا كود الإرسال للـ API باستخدام HttpClient.post(...)
    } else {
      this.jobForm.markAllAsTouched();
    }
  }
}
