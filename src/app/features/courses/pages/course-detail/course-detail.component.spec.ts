import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CourseDetailComponent } from './course-detail.component';

describe('CourseDetailComponent', () => {
  let component: CourseDetailComponent;
  let fixture: ComponentFixture<CourseDetailComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
      imports: [CourseDetailComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CourseDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('builds a real, shareable URL for a heading', () => {
    expect(fixture.componentInstance.tocHref('intro')).toContain('#intro');
    expect(fixture.componentInstance.tocHref('intro')).not.toContain('javascript');
  });

  it('leaves modified clicks to the browser and scrolls on plain clicks', () => {
    const cmp = fixture.componentInstance;
    const spy = spyOn(cmp, 'scrollTo');
    const modified = new MouseEvent('click', { button: 0, ctrlKey: true, cancelable: true });
    cmp.onTocClick(modified, 'intro');
    expect(modified.defaultPrevented).toBeFalse();
    expect(spy).not.toHaveBeenCalled();

    const plain = new MouseEvent('click', { button: 0, cancelable: true });
    cmp.onTocClick(plain, 'intro');
    expect(plain.defaultPrevented).toBeTrue();
    expect(spy).toHaveBeenCalledWith('intro');
  });
});
