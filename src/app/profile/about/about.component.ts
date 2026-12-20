import { Component, OnDestroy, OnInit } from '@angular/core';

@Component({
  selector: 'app-about',
  templateUrl: './about.component.html',
  styleUrls: ['./about.component.scss']
})
export class AboutComponent implements OnInit, OnDestroy {

  public experience: string = '';
  public activeTab: 'profile' | 'impact' = 'profile';
  public copied = false;
  private copyTimer?: ReturnType<typeof setTimeout>;

  public roles = [
    { icon: 'fa-solid fa-bug-slash', label: 'Developing bug-free applications' },
    { icon: 'fa-solid fa-comments', label: 'Participating in backlog grooming & requirement analysis' },
    { icon: 'fa-solid fa-magnifying-glass-chart', label: 'Conducting code reviews for junior developers' },
    { icon: 'fa-solid fa-vial', label: 'Writing unit tests for specific user stories' },
    { icon: 'fa-solid fa-people-group', label: 'Collaborating with the architecture team' },
    { icon: 'fa-solid fa-clock', label: 'Delivering applications within set deadlines' },
  ];

  ngOnInit() {
    this.calculateExperience();
  }

  ngOnDestroy() {
    if (this.copyTimer) clearTimeout(this.copyTimer);
  }

  public copySnippet() {
    const text = this.activeTab === 'profile'
      ? `export const engineer = {\n  name: "Kavinkumar M",\n  role: "Angular & Next.js Developer",\n  experience: "${this.experience}+ years",\n  location: "Erode, Tamil Nadu",\n  stack: ["Angular 17+", "Next.js 16", "TypeScript", "Firebase"],\n  available: true\n};`
      : `{\n  "storefronts": ["Fossil India", "Watch Station India"],\n  "enterpriseAppsMigrated": "5+ (Angular v12 → v17)",\n  "familiesImpacted": "2,400+ (Minyfin)",\n  "openSourcePackage": "next-server-api-debugger"\n}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => this.triggerCopied()).catch(() => {});
    }
  }

  private triggerCopied() {
    this.copied = true;
    if (this.copyTimer) clearTimeout(this.copyTimer);
    this.copyTimer = setTimeout(() => { this.copied = false; }, 1800);
  }

  private calculateExperience() {
    const startDate = new Date(2022, 8);
    const currentDate = new Date();
    let years = currentDate.getFullYear() - startDate.getFullYear();
    let months = currentDate.getMonth() - startDate.getMonth();
    if (months < 0) { years--; months += 12; }
    this.experience = `${years}.${months}`;
  }

}
