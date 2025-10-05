import { Component,ViewChild,ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.scss']
})
export class AdminDashboardComponent {

  sidebarState: 'expanded' | 'compact' = 'expanded';
  searchTerm: string = '';
  // فتح وإغلاق الـ dialog
@ViewChild('suspendDialog') suspendDialog!: ElementRef<HTMLDialogElement>;
 @ViewChild('userDialog') userDialog!: ElementRef<HTMLDialogElement>;
  selectedUser: any = null; // المستخدم المختار للـ Modal

  toggleSidebar() {
    this.sidebarState = this.sidebarState === 'expanded' ? 'compact' : 'expanded';
  }

  user = {
    name: 'Ahmed Alahmad',
    email: 'example12@gmail.com',
    avatar: 'https://i.pravatar.cc/150?img=3'
  };

  stats = [
    { title: 'عدد المستخدمين', count: 20, total: null, icon: '🧑‍💼', bg: 'bg-blue-100', color: 'text-blue-500' },
     { title: 'الحسابات المتوقفة ', count: 100, total: 200, icon: '✅', bg: 'bg-green-100', color: 'text-green-500' },
    { title: 'الحسابات الفعّالة ', count: 100, total: 200, icon: '💬', bg: 'bg-yellow-100', color: 'text-yellow-500' },
    { title: 'إجمالي الوظائف ', count: 100, total: 200, icon: '🔔', bg: 'bg-red-100', color: 'text-red-500' },
  ];

  requests = [
    { status: 'نشط', company: 'الشركة أ', job: 'مصمم UI/UX', name: 'أحمد الأحمد', email: 'ahmed@gmail.com', avatar: 'https://i.pravatar.cc/150?img=3', selected: false },
    { status: 'محظور', company: 'الشركة ب', job: 'مصمم UI/UX', name: 'محمد علي', email: 'mohamed@gmail.com', avatar: 'https://i.pravatar.cc/150?img=4', selected: false },
    { status: 'موقوف', company: 'الشركة ج', job: 'مصمم UI/UX', name: 'سارة حسن', email: 'sara@gmail.com', avatar: 'https://i.pravatar.cc/150?img=5', selected: false },
        { status: 'نشط', company: 'الشركة أ', job: 'مصمم UI/UX', name: 'أحمد الأحمد', email: 'ahmed@gmail.com', avatar: 'https://i.pravatar.cc/150?img=3', selected: false },
                { status: 'نشط', company: 'الشركة أ', job: 'مصمم UI/UX', name: 'أحمد الأحمد', email: 'ahmed@gmail.com', avatar: 'https://i.pravatar.cc/150?img=3', selected: false },
    { status: 'محظور', company: 'الشركة ب', job: 'مصمم UI/UX', name: 'محمد علي', email: 'mohamed@gmail.com', avatar: 'https://i.pravatar.cc/150?img=4', selected: false },
    { status: 'محظور', company: 'الشركة ب', job: 'مصمم UI/UX', name: 'محمد علي', email: 'mohamed@gmail.com', avatar: 'https://i.pravatar.cc/150?img=4', selected: false },
    { status: 'موقوف', company: 'الشركة ج', job: 'مصمم UI/UX', name: 'سارة حسن', email: 'sara@gmail.com', avatar: 'https://i.pravatar.cc/150?img=5', selected: false },
    { status: 'موقوف', company: 'الشركة ج', job: 'مصمم UI/UX', name: 'سارة حسن', email: 'sara@gmail.com', avatar: 'https://i.pravatar.cc/150?img=5', selected: false },
  ];

  // فلترة الجدول حسب البحث
  get filteredRequests() {
    return this.requests.filter(r =>
      r.name.includes(this.searchTerm) ||
      r.email.includes(this.searchTerm) ||
      r.company.includes(this.searchTerm) ||
      r.job.includes(this.searchTerm)
    );
  }

  // تحديد جميع الطلبات
  toggleAll(event: any) {
    this.requests.forEach(r => r.selected = event.target.checked);
  }



 // فتح نافذة التفاصيل
   viewDetails(user: any) {
    this.selectedUser = user;
    this.userDialog.nativeElement.showModal(); // فتح الـ dialog
  }

  //اغلاق النافذة
closeDialog() {
    this.userDialog.nativeElement.close(); // غلق الـ dialog
    this.selectedUser = null;
  }

// زر الحظر / توقيف
  suspendUser(user: any) {
    this.selectedUser = user;                // اختر المستخدم
  this.suspendDialog.nativeElement.showModal(); // افتح نافذة الحظر
  }

// تبديل حالة المستخدم مباشرة بالزر في الجدول
toggleUserStatus(user: any) {
  user.status = user.status === 'نشط' ? 'موقوف' : user.status === 'موقوف' ? 'محظور' : 'نشط';
}



closeSuspendDialog() {
  this.suspendDialog.nativeElement.close();
  this.selectedUser = null;
}

suspendUserConfirm() {
  if(this.selectedUser) {
    this.selectedUser.status = 'محظور';
  }
  this.closeSuspendDialog();
}

pauseUserConfirm() {
  if(this.selectedUser) {
    this.selectedUser.status = 'موقوف';
  }
  this.closeSuspendDialog();
}

confirmSuspend() {
  if(this.selectedUser){
    // تبديل الحالة
    this.selectedUser.status = this.selectedUser.status === 'نشط' ? 'موقوف' : 'محظور';
  }
  this.closeSuspendDialog();
}


 
}
