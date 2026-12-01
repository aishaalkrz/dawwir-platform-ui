/* eslint-disable @angular-eslint/no-output-native */
import { Component, EventEmitter, Output, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { JobSearchDto } from 'src/app/models/jobs.model';

@Component({
  selector: 'app-search-job',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './search-job.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './search-job.component.scss',
})
export class SearchJobComponent {
  @Output() search = new EventEmitter<JobSearchDto>();

  keyword = '';

  // ⬅︎ يرسل بحث عند الضغط/إنتر
  onSearch(): void {
    const criteria: JobSearchDto = {
      keyword: this.keyword.trim() || undefined,
    };
    this.search.emit(criteria);
  }

  // ⬅︎ لو المستخدم مسح كل النص، نرجّع أحدث الوظائف فورًا
  onKeywordChange(value: string): void {
    this.keyword = value;
    if (!this.keyword.trim()) {
      this.search.emit({}); // criteria فارغة = ريست
    }
  }

  // زر المسح (اختياري)
  clear(): void {
    this.keyword = '';
    this.search.emit({}); // ريست مباشرة
  }
}
