import { Component, ElementRef, NgZone, AfterViewInit, OnDestroy } from '@angular/core';
import { SeoService } from '../seo.service';
import { mountInteractions } from './interaction-engine';


@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements AfterViewInit, OnDestroy {

  public currentYear = new Date().getFullYear();
  public npmCopied = false;
  private npmCopyTimer?: ReturnType<typeof setTimeout>;

  public sections = [
    { id: 'introduction', title: 'Introduction' },
    { id: 'about', title: 'About Me' },
    { id: 'experience', title: 'Experience' },
    { id: 'projects', title: 'Projects' },
    { id: 'skill', title: 'Skills' },
    { id: 'education', title: 'Education' },
    { id: 'certifications', title: 'Certifications' },
    { id: 'achievements', title: 'Achievements' },
    { id: 'contact', title: 'Contact' }
  ];

  private motionObserver?: IntersectionObserver;
  private chapterObserver?: IntersectionObserver;
  private systemsLoadObserver?: IntersectionObserver;
  private experienceLoadObserver?: IntersectionObserver;
  private contactLoadObserver?: IntersectionObserver;
  private systemsSceneDispose?: () => void;
  private experienceSceneDispose?: () => void;
  private contactSceneDispose?: () => void;
  private systemsSceneLoading = false;
  private experienceSceneLoading = false;
  private contactSceneLoading = false;
  private interactionsDispose?: () => void;
  private destroyed = false;
  private motionCancelled = false;
  private lastScrollY = 0;
  private startMotion = () => void this.zone.runOutsideAngular(() => this.initMotion());
  private onSceneResize = () => this.zone.runOutsideAngular(() => {
    if (window.innerWidth < 900) {
      this.systemsLoadObserver?.disconnect();
      this.systemsLoadObserver = undefined;
      this.systemsSceneDispose?.();
      this.systemsSceneDispose = undefined;
    } else this.initSystemsScene();

    if (window.innerWidth < 1025) {
      this.experienceLoadObserver?.disconnect();
      this.experienceLoadObserver = undefined;
      this.experienceSceneDispose?.();
      this.experienceSceneDispose = undefined;
    } else this.initExperienceScene();
  });

  constructor(private seo: SeoService, private element: ElementRef<HTMLElement>, private zone: NgZone) { this.seo.update(); }

  ngAfterViewInit() {
    if (window.location.hash) {
      const sectionId = decodeURIComponent(window.location.hash.slice(1));
      requestAnimationFrame(() => document.getElementById(sectionId)?.scrollIntoView({ behavior: 'instant' }));
    }
    this.initChapters();
    this.zone.runOutsideAngular(() => {
      this.interactionsDispose = mountInteractions(this.element.nativeElement);
      this.initSystemsScene();
      this.initExperienceScene();
      this.initContactScene();
      window.addEventListener('resize', this.onSceneResize, { passive: true });
    });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    this.zone.runOutsideAngular(() => {
      requestAnimationFrame(() => void this.initMotion());
    });
  }

  private initSystemsScene(): void {
    const host = this.element.nativeElement.querySelector<HTMLElement>('[data-systems-scene]');
    if (!host || this.systemsLoadObserver || this.systemsSceneLoading || this.systemsSceneDispose ||
        !('IntersectionObserver' in window) || !('WebGLRenderingContext' in window) ||
        window.innerWidth < 900 || !window.matchMedia('(hover: hover) and (pointer: fine)').matches ||
        window.matchMedia('(prefers-reduced-motion: reduce), (prefers-reduced-data: reduce)').matches) return;
    this.systemsLoadObserver = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      this.systemsLoadObserver?.disconnect();
      this.systemsLoadObserver = undefined;
      this.systemsSceneLoading = true;
      try {
        const { createSystemsScene } = await import('./introduction/hero-scene');
        if (!this.destroyed && window.innerWidth >= 900) this.systemsSceneDispose = createSystemsScene(host);
      } catch { /* The CSS modules remain visible when WebGL is unavailable. */ }
      this.systemsSceneLoading = false;
    }, { rootMargin: '250px' });
    this.systemsLoadObserver.observe(host);
  }

  private initExperienceScene(): void {
    const host = this.element.nativeElement.querySelector<HTMLElement>('[data-experience-scene]');
    if (!host || this.experienceLoadObserver || this.experienceSceneLoading || this.experienceSceneDispose ||
        !('IntersectionObserver' in window) || !('WebGLRenderingContext' in window) ||
        window.innerWidth < 1025 ||
        window.matchMedia('(prefers-reduced-motion: reduce), (prefers-reduced-data: reduce)').matches) return;
    this.experienceLoadObserver = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      this.experienceLoadObserver?.disconnect();
      this.experienceLoadObserver = undefined;
      this.experienceSceneLoading = true;
      try {
        const { createExperienceScene } = await import('./introduction/hero-scene');
        if (!this.destroyed && window.innerWidth >= 1025) this.experienceSceneDispose = createExperienceScene(host);
      } catch { /* Graceful fallback when WebGL is unavailable. */ }
      this.experienceSceneLoading = false;
    }, { rootMargin: '250px' });
    this.experienceLoadObserver.observe(host);
  }

  private initContactScene(): void {
    const host = this.element.nativeElement.querySelector<HTMLElement>('[data-contact-scene]');
    if (!host || this.contactLoadObserver || this.contactSceneLoading || this.contactSceneDispose ||
        !('IntersectionObserver' in window) || !('WebGLRenderingContext' in window) ||
        window.innerWidth < 768 ||
        window.matchMedia('(prefers-reduced-motion: reduce), (prefers-reduced-data: reduce)').matches) return;
    this.contactLoadObserver = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      this.contactLoadObserver?.disconnect();
      this.contactLoadObserver = undefined;
      this.contactSceneLoading = true;
      try {
        const { createContactScene } = await import('./introduction/hero-scene');
        if (!this.destroyed) this.contactSceneDispose = createContactScene(host);
      } catch { /* Graceful fallback when WebGL is unavailable. */ }
      this.contactSceneLoading = false;
    }, { rootMargin: '250px' });
    this.contactLoadObserver.observe(host);
  }

  private initChapters(): void {
    if (!('IntersectionObserver' in window)) return;
    const chapters: [string, string][] = [
      ['#introduction', 'intro'], ['.hero-reel', 'craft'],
      ['#about', 'about'], ['#experience', 'experience'],
      ['#projects', 'projects'], ['#npm-package', 'open-source'],
      ['.chapter-bridge--systems', 'systems'], ['#skill', 'skills'],
      ['#education', 'education'], ['#contact', 'contact']
    ];
    const targets = chapters.map(([selector, name]) => ({
      element: this.element.nativeElement.querySelector<HTMLElement>(selector), name
    })).filter((item): item is { element: HTMLElement; name: string } => !!item.element);
    const update = () => {
      const center = window.innerHeight * .48;
      const current = targets.find(({ element }) => {
        const rect = element.getBoundingClientRect();
        return rect.top <= center && rect.bottom >= center;
      });
      if (!current) return;
      document.documentElement.dataset['chapter'] = current.name;
      for (const item of targets) {
        if (item.element.classList.contains('chapter-bridge')) {
          item.element.classList.toggle('is-active', item === current);
        }
      }
    };
    this.chapterObserver = new IntersectionObserver(update, { rootMargin: '-40% 0px -40% 0px' });
    for (const item of targets) this.chapterObserver.observe(item.element);
    update();
  }

  private async initMotion(): Promise<void> {
    try {
      const { default: anime } = await import('animejs');
      if (this.motionCancelled) return;
      const selectors = '.reel-heading, .reel-card, .chapter-bridge__copy, .chapter-bridge__visual, .about-header, .kpi-tile, .about-intro-card, .ide-card, .about-right, .about-section .role-item, .experience-section .section-header, .timeline-item, .category-header, .project-toolbar, .personal-card, .proto-row, .npm-feature-copy, .npm-feature-visual, .skills-header, .skill-bar-item, .bento-card, .education-section .section-header, .certifications-section .section-header, .achievements-section .section-header, .edu-card, .cert-card, .achievement-card, .contact-headline, .contact-grid';
      const nodes = Array.from(this.element.nativeElement.querySelectorAll<HTMLElement>(selectors));
      this.lastScrollY = window.scrollY;
      this.motionObserver = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const node = entry.target as HTMLElement;
          this.motionObserver?.unobserve(node);
          if (!node.classList.contains('motion-pending')) continue;
          anime.remove(node);
          node.classList.remove('motion-pending');
          const visual = node.matches('.chapter-bridge__visual, .npm-feature-visual');
          const card = node.matches('.reel-card, .personal-card, .bento-card, .edu-card, .cert-card, .achievement-card');
          const fill = node.matches('.skill-bar-item') ? node.querySelector<HTMLElement>('.skill-fill') : null;
          anime({
            targets: node,
            opacity: [0, 1],
            translateX: [visual ? 20 : 0, 0],
            translateY: [card ? 22 : 16, 0],
            duration: card ? 560 : 500,
            delay: card ? (nodes.indexOf(node) % 3) * 55 : 0,
            easing: 'easeOutQuart',
            complete: () => { node.style.removeProperty('opacity'); node.style.removeProperty('transform'); }
          });
          if (fill) {
            fill.style.transformOrigin = 'left center';
            anime({
              targets: fill,
              scaleX: [0, 1],
              duration: 760,
              delay: 120,
              easing: 'easeOutExpo',
              complete: () => { fill.style.removeProperty('transform'); fill.style.removeProperty('transform-origin'); }
            });
          }
        }
      }, { threshold: 0.06, rootMargin: '0px 0px -40px 0px' });
      for (const node of nodes) {
        const rect = node.getBoundingClientRect();
        if (rect.top > window.innerHeight - 20) {
          node.classList.add('motion-pending');
          this.motionObserver.observe(node);
        }
      }
    } catch {
      // Content stays visible when the optional animation chunk cannot load.
      this.element.nativeElement.querySelectorAll('.motion-pending').forEach(node => node.classList.remove('motion-pending'));
    }
  }

  public copyNpmCommand(): void {
    const cmd = 'npm i -D next-server-api-debugger';
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(cmd).then(() => {
        this.npmCopied = true;
        if (this.npmCopyTimer) clearTimeout(this.npmCopyTimer);
        this.npmCopyTimer = setTimeout(() => { this.npmCopied = false; }, 1800);
      }).catch(() => {});
    }
  }

  ngOnDestroy() {
    this.destroyed = true;
    this.motionCancelled = true;
    if (this.npmCopyTimer) clearTimeout(this.npmCopyTimer);
    this.motionObserver?.disconnect();
    this.chapterObserver?.disconnect();
    this.systemsLoadObserver?.disconnect();
    this.experienceLoadObserver?.disconnect();
    this.contactLoadObserver?.disconnect();
    this.systemsSceneDispose?.();
    this.experienceSceneDispose?.();
    this.contactSceneDispose?.();
    this.interactionsDispose?.();
    window.removeEventListener('resize', this.onSceneResize);
    delete document.documentElement.dataset['chapter'];
    window.removeEventListener('scroll', this.startMotion);
  }

}
