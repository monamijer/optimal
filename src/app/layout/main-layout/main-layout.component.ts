import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { HeaderComponent } from '../header/header.component';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { LayoutService } from '../../core/services/layout.service';
import { FooterComponent } from '../footer/footer.component';
import { SearchDialogComponent } from '../../features/search/search-dialog.component';
import { StorageNoticeComponent } from '../../shared/storage-notice/storage-notice.component';
import { BackupReminderComponent } from '../../features/backup/backup-reminder.component';
import { BreadcrumbComponent } from '../../shared/breadcrumb/breadcrumb.component';

@Component({
  selector: 'app-main-layout',
  imports: [HeaderComponent, SidebarComponent, FooterComponent, BreadcrumbComponent, BackupReminderComponent, StorageNoticeComponent, SearchDialogComponent, RouterOutlet],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.css'
})
export class MainLayoutComponent {
    constructor(public layout: LayoutService) {}
}
