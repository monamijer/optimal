import { TPipe } from '../../core/i18n/t.pipe';
import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { HeaderComponent } from '../header/header.component';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { LayoutService } from '../../core/services/layout.service';
import { FooterComponent } from '../footer/footer.component';
import { SearchDialogComponent } from '../../features/search/search-dialog.component';
import { UpdateNoticeComponent } from '../../shared/update-notice/update-notice.component';
import { StorageNoticeComponent } from '../../shared/storage-notice/storage-notice.component';
import { BackupReminderComponent } from '../../features/backup/backup-reminder.component';
import { BreadcrumbComponent } from '../../shared/breadcrumb/breadcrumb.component';

@Component({
  selector: 'app-main-layout',
  imports: [HeaderComponent, SidebarComponent, FooterComponent, BreadcrumbComponent, BackupReminderComponent, StorageNoticeComponent, UpdateNoticeComponent, SearchDialogComponent, RouterOutlet, TPipe],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.css'
})
export class MainLayoutComponent {
    constructor(public layout: LayoutService) {}

    /** The app uses the router, so a plain "#contenu" link would navigate to the home page: move the focus instead. */
    skipToContent(event: Event): void {
        event.preventDefault();
        const main = document.getElementById('contenu');
        main?.focus({ preventScroll: true });
        main?.scrollIntoView();
    }
}
