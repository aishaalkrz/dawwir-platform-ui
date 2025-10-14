/* eslint-disable @angular-eslint/prefer-inject */
import { CommonModule } from '@angular/common';
import { Component, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Location as NgLocation } from '@angular/common';

import {
  CompanyDetailDto,
  CompanyJobDto,
  CompanyReviewDto,
  CreateReviewDto,
  UpdateReviewDto,
  CompanyRatingStatsDto,
} from 'src/app/models/company.models';
import { CompanyService } from 'src/app/services/company.service';
import { fileUrl } from 'src/environments/environment';

// 👇 خدمات للتوثيق والتنبيهات (موجودة عندكم مسبقاً)
import { AuthService } from 'libs/data-access/auth/auth.service';
import { NotificationService } from 'libs/shared/ui/notification/notification.service';

@Component({
  selector: 'app-user-company-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './user-company-detail.component.html',
  styleUrls: ['./user-company-detail.component.scss'],
})
export class UserCompanyDetailComponent {
  private route = inject(ActivatedRoute);
  private companyService = inject(CompanyService);
  private location = inject(NgLocation);

  // 🔐 لمعرفة المستخدم الحالي وعرض "أنت" + تأكيد الحذف والتوست
  private auth = inject(AuthService);
  private notify = inject(NotificationService);

  // ==== Route param (id / companyId) ====
  companyId!: number;
  private getParamDeep(keys: string[] = ['id', 'companyId']): string | null {
    let r: ActivatedRoute | null = this.route;
    while (r) {
      for (const k of keys) {
        const v = r.snapshot.paramMap.get(k);
        if (v) return v;
      }
      r = r.parent ?? null;
    }
    return null;
  }

  // ==== State ====
  loading = signal<boolean>(true);
  error = signal<string | null>(null);

  detail = signal<CompanyDetailDto | null>(null);
  jobs = signal<CompanyJobDto[]>([]);
  stats = signal<{ average: number; total: number; dist: Record<number, number> } | null>(null);

  // Reviews list
  reviews = signal<CompanyReviewDto[]>([]);
  reviewsPage = signal<number>(1);
  reviewsPageSize = 10;
  hasMoreReviews = signal<boolean>(true);

  // My review
  myReview = signal<CompanyReviewDto | null>(null);
  myRating = signal<number>(0);
  myComment = signal<string>('');

  // ==== Rating Modal state ====
  ratingModalOpen = signal<boolean>(false);
  savingReview = signal<boolean>(false);
  saveError = signal<string | null>(null);

  // 🔐 المستخدم الحالي
  currentUserId = computed<number | null>(() => this.auth.getUserId?.() ?? null);

  // ==== Lifecycle ====
  ngOnInit() {
    const idStr = this.getParamDeep();
    const idNum = Number(idStr);
    if (!idStr || Number.isNaN(idNum) || idNum <= 0) {
      this.error.set('معرّف الشركة غير صالح');
      this.loading.set(false);
      return;
    }
    this.companyId = idNum;
    this.loadAll();
  }

  // ==== Computed / helpers ====
  get companyLogo() {
    const logo = this.detail()?.logoUrl ?? null;
    return fileUrl(logo);
  }

  formatRating(v?: number) {
    return (v ?? 0).toFixed(1);
  }

  joinAddress(city?: string | null, state?: string | null): string {
    const parts = [city, state].filter((val): val is string => !!val && val.trim().length > 0);
    return parts.join(' • ');
  }

  locationText() {
    const d = this.detail();
    if (!d) return '';
    const parts = [d.addressCity, d.addressState, d.addressCountry].filter(Boolean);
    return parts.join(' • ');
  }

  // عرض اسم الكاتب: لو هو المستخدم الحالي => "أنت"
  authorLabel = (r: CompanyReviewDto) =>
    r.userId === this.currentUserId() ? 'أنت' : (r.userFullName || '—');

  // ==== Navigation ====
  goBack() { this.location.back(); }

  // ==== Load all ====
  reload() {
    this.loading.set(true);
    this.error.set(null);
    this.reviews.set([]);
    this.reviewsPage.set(1);
    this.hasMoreReviews.set(true);
    this.loadAll();
  }

  private loadAll() {
    this.loading.set(true);
    this.error.set(null);

    const d$ = this.companyService.getCompanyDetails(this.companyId);
    const j$ = this.companyService.getCompanyActiveJobs(this.companyId);
    const s$ = this.companyService.getCompanyRatingStats(this.companyId);
    const mine$ = this.companyService.getMyReview(this.companyId);

    d$.subscribe({
      next: (d) => this.detail.set(d ?? null),
      error: () => this.error.set('تعذر تحميل تفاصيل الشركة'),
    });

    j$.subscribe({
      next: (items) => this.jobs.set(items ?? []),
    });

    s$.subscribe({
      next: (st) => this.stats.set(this.normalizeStats(st)),
    });

    mine$.subscribe({
      next: (r) => {
        this.myReview.set(r);
        if (r) {
          this.myRating.set(r.rating);
          this.myComment.set(r.reviewText ?? '');
        }
      },
      error: () => { /* ignore 404 */ },
    });

    this.loadMoreReviews(true);
    setTimeout(() => this.loading.set(false), 250);
  }

  private normalizeStats(st: CompanyRatingStatsDto | null | undefined) {
    const s = st ?? {
      averageRating: 0,
      totalReviews: 0,
      fiveStarsCount: 0,
      fourStarsCount: 0,
      threeStarsCount: 0,
      twoStarsCount: 0,
      oneStarCount: 0,
    };
    const dist: Record<number, number> = {
      5: s.fiveStarsCount,
      4: s.fourStarsCount,
      3: s.threeStarsCount,
      2: s.twoStarsCount,
      1: s.oneStarCount,
    };
    return { average: s.averageRating ?? 0, total: s.totalReviews ?? 0, dist };
  }

  loadMoreReviews(reset = false) {
    const page = reset ? 1 : this.reviewsPage() + 1;
    this.companyService.getCompanyReviews(this.companyId, page, this.reviewsPageSize).subscribe({
      next: (list) => {
        const items = list ?? [];
        if (reset) this.reviews.set(items);
        else this.reviews.update((prev) => [...prev, ...items]);

        this.reviewsPage.set(page);
        if (items.length < this.reviewsPageSize) this.hasMoreReviews.set(false);
      },
      error: () => {
        this.hasMoreReviews.set(false);
      },
    });
  }

  // ==== Rating modal controls ====
  openRatingModal() {
    this.saveError.set(null);
    this.ratingModalOpen.set(true);
  }

  closeRatingModal() {
    this.ratingModalOpen.set(false);
    this.saveError.set(null);
  }

  startEdit() {
    const mine = this.myReview();
    if (mine) {
      this.myRating.set(mine.rating);
      this.myComment.set(mine.reviewText ?? '');
    }
    this.openRatingModal();
  }

  cancelEdit() {
    const mine = this.myReview();
    this.myRating.set(mine?.rating ?? 0);
    this.myComment.set(mine?.reviewText ?? '');
    this.closeRatingModal();
  }

  setStar(v: number) { this.myRating.set(v); }

  // ==== Save / Update / Delete review ====
  saveReview() {
    const rating = this.myRating();
    const reviewText = (this.myComment() || '').trim();
    if (!rating || rating < 1 || rating > 5) return;

    this.savingReview.set(true);
    this.saveError.set(null);

    const mine = this.myReview();

    if (!mine) {
      const dto: CreateReviewDto = { companyId: this.companyId, rating, reviewText: reviewText || undefined };
      this.companyService.addReview(this.companyId, dto).subscribe({
        next: (res) => {
          const created = res.data!;
          this.myReview.set(created);
          this.reviews.update((prev) => [created, ...prev]);
          this.reloadStatsAndTop();
          this.savingReview.set(false);
          this.closeRatingModal();
          this.notify.success?.('تم إضافة تقييمك بنجاح.');
        },
        error: (err) => {
          this.savingReview.set(false);
          this.saveError.set(err?.error?.message || 'فشل حفظ التقييم');
          this.notify.error?.('تعذر حفظ التقييم.');
        },
      });
    } else {
      const dto: UpdateReviewDto = { reviewId: mine.reviewId, rating, reviewText: reviewText || undefined };
      this.companyService.updateReview(mine.reviewId, dto).subscribe({
        next: (res) => {
          const updated = res.data!;
          this.myReview.set(updated);
          this.reviews.update((prev) => prev.map((r) => (r.reviewId === updated.reviewId ? updated : r)));
          this.reloadStatsAndTop();
          this.savingReview.set(false);
          this.closeRatingModal();
          this.notify.success?.('تم تحديث تقييمك.');
        },
        error: (err) => {
          this.savingReview.set(false);
          this.saveError.set(err?.error?.message || 'فشل تحديث التقييم');
          this.notify.error?.('تعذر تحديث التقييم.');
        },
      });
    }
  }

  async deleteReview() {
    const mine = this.myReview();
    if (!mine) return;

    // ✅ تأكيد قبل الحذف
    const ok = await this.notify.confirm?.('هل تريد حذف تقييمك؟', 'تأكيد الحذف');
    if (!ok) return;

    this.companyService.deleteReview(mine.reviewId).subscribe({
      next: () => {
        this.myReview.set(null);
        this.myRating.set(0);
        this.myComment.set('');
        this.reviews.update((prev) => prev.filter((r) => r.reviewId !== mine.reviewId));
        this.reloadStatsAndTop();
        this.notify.success?.('تم حذف تقييمك.');
      },
      error: () => {
        this.notify.error?.('تعذر حذف التقييم.');
      }
    });
  }

  private reloadStatsAndTop() {
    this.companyService.getCompanyRatingStats(this.companyId).subscribe((st) => {
      this.stats.set(this.normalizeStats(st));
    });
  }
}
