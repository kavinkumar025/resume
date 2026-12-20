import { Component, OnInit } from '@angular/core';
import { PERSONAL_PROJECTS, PERSONAL_PROTOTYPES } from './personal-projects';

export type ProjectFilter = 'all' | 'open-source' | 'nextjs' | 'angular';

@Component({
  selector: 'app-experience',
  templateUrl: './experience.component.html',
  styleUrls: ['./experience.component.scss']
})
export class ExperienceComponent implements OnInit {
  readonly projectNames = ["Self-service", "Internal tools", "Revalsys ERP", "Watch Station", "Fossil India"];
  activeProject = 2;
  readonly personalProjects = PERSONAL_PROJECTS;
  readonly personalPrototypes = PERSONAL_PROTOTYPES;

  readonly filters: { id: ProjectFilter; label: string }[] = [
    { id: 'all', label: 'All Projects' },
    { id: 'open-source', label: 'Open Source' },
    { id: 'nextjs', label: 'Next.js' },
    { id: 'angular', label: 'Angular' }
  ];
  activeFilter: ProjectFilter = 'all';

  totalExperience = '';
  currentJobDuration = '';

  ngOnInit(): void {
    this.calculateDurations();
  }

  get filteredPersonalProjects() {
    if (this.activeFilter === 'all') return this.personalProjects;
    return this.personalProjects.filter(project => {
      const joined = project.technologies.join(' ').toLowerCase();
      if (this.activeFilter === 'open-source') return joined.includes('npm') || !!project.badge;
      if (this.activeFilter === 'nextjs') return joined.includes('next.js');
      if (this.activeFilter === 'angular') return joined.includes('angular');
      return true;
    });
  }

  prevProject(): void {
    this.activeProject = (this.activeProject - 1 + this.projectNames.length) % this.projectNames.length;
  }

  nextProject(): void {
    this.activeProject = (this.activeProject + 1) % this.projectNames.length;
  }

  setFilter(filter: ProjectFilter): void {
    this.activeFilter = filter;
  }

  private calculateDurations(): void {
    const now = new Date();
    const totalStart = new Date(2022, 8);
    let ty = now.getFullYear() - totalStart.getFullYear();
    let tm = now.getMonth() - totalStart.getMonth();
    if (tm < 0) { ty--; tm += 12; }
    this.totalExperience = ty > 0
      ? `${ty} yr${ty > 1 ? 's' : ''}${tm > 0 ? ' ' + tm + ' mo' : ''}`
      : `${tm} mo`;

    const curStart = new Date(2025, 0);
    let cy = now.getFullYear() - curStart.getFullYear();
    let cm = now.getMonth() - curStart.getMonth();
    if (cm < 0) { cy--; cm += 12; }
    this.currentJobDuration = cy > 0
      ? `${cy} yr${cy > 1 ? 's' : ''}${cm > 0 ? ' ' + cm + ' mo' : ''}`
      : `${cm} mo`;
  }
}
