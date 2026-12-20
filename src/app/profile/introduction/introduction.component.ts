import { AfterViewInit, Component, ElementRef, NgZone, OnDestroy, ViewChild } from '@angular/core';
@Component({
  selector: 'app-introduction',
  templateUrl: './introduction.component.html',
  styleUrls: ['./introduction.component.scss']
})

export class IntroductionComponent implements AfterViewInit, OnDestroy {

  @ViewChild('heroSection') heroSection!: ElementRef<HTMLElement>;
  @ViewChild('portraitStage') portraitStage!: ElementRef<HTMLElement>;
  @ViewChild('sceneHost') sceneHost!: ElementRef<HTMLElement>;

  public myPhoneNumber = '919092850954';
  public experience: string = '';

  private pointerFrame = 0;
  private pointerX = 0;
  private pointerY = 0;
  private sceneDispose?: () => void;
  private sceneLoading = false;
  private destroyed = false;
  private onPointer = (event: PointerEvent) => this.onHeroPointerMove(event);
  private onLeave = () => this.resetHeroPointer();
  private onSceneEnter = () => {
    if (this.sceneLoading) return;
    this.sceneLoading = true;
    void this.loadScene();
  };
  private loadScene = async () => {
    try {
      const { createHeroScene } = await import('./hero-scene');
      if (!this.destroyed && this.sceneHost?.nativeElement) {
        this.zone.runOutsideAngular(() => { this.sceneDispose = createHeroScene(this.sceneHost.nativeElement); });
      }
    } catch { /* The CSS hero remains available if WebGL is unsupported. */ }
  };

  constructor(private zone: NgZone) {
    this.calculateExperience();
  }

  ngAfterViewInit() {
    this.zone.runOutsideAngular(() => {
      this.portraitStage.nativeElement.addEventListener('pointermove', this.onPointer, { passive: true });
      this.portraitStage.nativeElement.addEventListener('pointerleave', this.onLeave);
    });
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reducedMotion) {
      this.zone.runOutsideAngular(() => void this.playHeroEntrance());
    }
    const canRender = window.innerWidth >= 768 &&
      !reducedMotion &&
      !window.matchMedia('(prefers-reduced-data: reduce)').matches &&
      'WebGLRenderingContext' in window;
    if (!canRender) return;
    this.onSceneEnter();
  }

  private async playHeroEntrance(): Promise<void> {
    try {
      const targets = Array.from(this.heroSection.nativeElement.querySelectorAll<HTMLElement>('.hero-anim'));
      if (!targets.length) return;
      const { default: anime } = await import('animejs');
      if (this.destroyed) return;
      anime({
        targets,
        opacity: [0, 1],
        translateY: [22, 0],
        duration: 720,
        delay: anime.stagger(65, { start: 60 }),
        easing: 'easeOutExpo',
        complete: () => {
          for (const el of targets) {
            el.style.removeProperty('opacity');
            el.style.removeProperty('transform');
          }
        }
      });
    } catch { /* Hero remains immediately visible if animation chunk fails. */ }
  }

  public onHeroPointerMove(event: PointerEvent) {
    if (event.pointerType === 'touch' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const hero = this.heroSection?.nativeElement;
    if (!hero) return;
    const rect = hero.getBoundingClientRect();
    this.pointerX = (event.clientX - rect.left) / rect.width;
    this.pointerY = (event.clientY - rect.top) / rect.height;
    if (this.pointerFrame) return;
    this.pointerFrame = requestAnimationFrame(() => {
      hero.style.setProperty('--pointer-x', `${this.pointerX * 100}%`);
      hero.style.setProperty('--pointer-y', `${this.pointerY * 100}%`);
      hero.style.setProperty('--tilt-x', `${(0.5 - this.pointerY) * 8}deg`);
      hero.style.setProperty('--tilt-y', `${(this.pointerX - 0.5) * 8}deg`);
      this.pointerFrame = 0;
    });
  }

  public resetHeroPointer() {
    const hero = this.heroSection?.nativeElement;
    if (!hero) return;
    if (this.pointerFrame) cancelAnimationFrame(this.pointerFrame);
    this.pointerFrame = 0;
    hero.style.setProperty('--tilt-x', '0deg');
    hero.style.setProperty('--tilt-y', '0deg');
    hero.style.setProperty('--pointer-x', '50%');
    hero.style.setProperty('--pointer-y', '45%');
  }

  public downloadPDF() {
    const pdfFilePath = 'assets/Kavinkumar_AngularDeveloper.pdf';
    const link = document.createElement('a');
    link.href = pdfFilePath;
    link.download = 'Kavinkumar_AngularDeveloper.pdf';
    link.dispatchEvent(new MouseEvent('click'));
    link.remove();
  }

  public calculateExperience() {
    const startDate = new Date(2022, 8);
    const currentDate = new Date();
    let years = currentDate.getFullYear() - startDate.getFullYear();
    let months = currentDate.getMonth() - startDate.getMonth();
    if (months < 0) {
      years--;
      months += 12;
    }
    this.experience = `${years}.${months}`;
  }

  ngOnDestroy() {
    this.destroyed = true;
    this.portraitStage?.nativeElement.removeEventListener('pointermove', this.onPointer);
    this.portraitStage?.nativeElement.removeEventListener('pointerleave', this.onLeave);
    this.portraitStage?.nativeElement.removeEventListener('pointerenter', this.onSceneEnter);
    this.sceneDispose?.();
    if (this.pointerFrame) cancelAnimationFrame(this.pointerFrame);

  }
}
