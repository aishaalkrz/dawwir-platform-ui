/* eslint-disable @angular-eslint/prefer-inject */
import { CommonModule, Location } from '@angular/common';
import { Component, OnInit, signal, computed, ElementRef, HostListener, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { CompanyListDto, CompanySearchParams } from 'src/app/models/company.models';
import { CompanyService } from 'src/app/services/company.service';
import { fileUrl } from 'src/environments/environment';

@Component({
  selector: 'app-list-copmany.component',
  imports: [CommonModule],
  templateUrl: './list-copmany.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './list-copmany.component.scss',
})
export class ListCompanyComponent implements OnInit {
  fileUrl = fileUrl;

  // البيانات
  companies = signal<CompanyListDto[]>([]);
  loading   = signal<boolean>(false);
  error     = signal<string | null>(null);

  // البحث والصفحات
  searchTerm  = signal<string>('');
  currentPage = signal<number>(1);
  pageSize    = signal<number>(12);
  totalPages  = signal<number>(1);
  totalCount  = signal<number>(0);

  // فلترة النجوم (قائمة مخصّصة)
  starFilter = signal<number | null>(null);
  starOpen   = signal<boolean>(false);
  starOptions = [
    { label: 'الكل', value: null },
    { label: '5+',  value: 5 },
    { label: '4+',  value: 4 },
    { label: '3+',  value: 3 },
    { label: '2+',  value: 2 },
    { label: '1+',  value: 1 },
  ];
  starLabel = computed(() => {
    const v = this.starFilter();
    return v == null ? 'الكل' : `+${v}`;
  });

  // الناتج بعد الفلترة المحلية
  filteredCompanies = computed(() => {
    const list = this.companies();
    const min  = this.starFilter();
    if (min == null) return list;
    return list.filter(c => Math.floor(c.averageRating || 0) >= min);
  });
  visibleCount = computed(() => this.filteredCompanies().length);

  constructor(
    private companyService: CompanyService,
    private router: Router,
    private location: Location,
    private elRef: ElementRef<HTMLElement>,
  ) {}

  ngOnInit(): void {
    this.loadCompanies();
  }

  // ngOnDestroy(): void {
  // }

  /** تحميل الشركات من الـ API */
  loadCompanies(): void {
    this.loading.set(true);
    this.error.set(null);

    const params: CompanySearchParams = {
      pageNumber: this.currentPage(),
      pageSize: this.pageSize()
    };

    const term = this.searchTerm()?.trim();
    if (term) params.searchTerm = term;

    this.companyService.getAllCompanies(params).subscribe({
      next: (response) => {
        this.companies.set(response.companies);
        this.totalCount.set(response.totalCount);
        this.totalPages.set(response.totalPages);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('خطأ في تحميل الشركات:', err);
        this.error.set('حدث خطأ في تحميل البيانات');
        this.totalPages.set(1);
        this.loading.set(false);
      }
    });
  }

  /** البحث عند الكتابة */
  onSearchChange(value: string): void {
    this.searchTerm.set(value);
    this.currentPage.set(1);
    this.loadCompanies();
  }

  /** ترقيم الصفحات */
  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
      this.loadCompanies();
    }
  }
  previousPage(): void { if (this.currentPage() > 1) this.goToPage(this.currentPage() - 1); }
  nextPage(): void     { if (this.currentPage() < this.totalPages()) this.goToPage(this.currentPage() + 1); }


  /** عرض الموقع */
  getLocationDisplay(company: CompanyListDto): string {
    return `${company.addressCity} - ${company.addressState}`;
  }

  /** صورة الشعار */
  getCompanyLogo(logoUrl: string | null | undefined): string {
    return fileUrl(logoUrl);
  }

  /** تنسيق التقييم */
  formatRating(rating: number): string {
    return rating ? rating.toFixed(1) : '0.0';
  }

  /** رجوع */
  goBack(): void {
    this.location.back();
  }

  /** فتح/إغلاق قائمة النجوم */
  toggleStarDropdown(ev?: Event): void {
    if (ev) ev.stopPropagation();
    this.starOpen.update(v => !v);
  }

  /** اختيار قيمة نجوم */
  chooseStar(v: number | null): void {
    this.starFilter.set(v);
    this.starOpen.set(false);
    // فلترة محلية فقط
  }

  /** أغلق القائمة عند النقر خارجها */
  @HostListener('document:click', ['$event'])
  _onDocClick(ev: MouseEvent): void {
    if (!this.starOpen()) return;
    const target = ev.target as HTMLElement | null;
    if (!target) return;
    const inside = !!target.closest('.stars-filter.custom-select');
    if (!inside) this.starOpen.set(false);
  }

onDetailsClick(companyId: number, ev: MouseEvent): void {
  ev.stopPropagation();
  this.goToCompanyDetails(companyId);
}


goToCompanyDetails(companyId: number): void {
  this.router.navigate(['/user/companies', companyId]); // ✅ الصحيح مع بنية المسارات لديك
}

}
