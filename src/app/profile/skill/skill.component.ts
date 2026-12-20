import { Component } from '@angular/core';

@Component({
  selector: 'app-skill',
  templateUrl: './skill.component.html',
  styleUrls: ['./skill.component.scss']
})
export class SkillComponent {
  primarySkills = [
    { name: 'Angular (13+)', percent: 95, level: 'Expert', icon: 'fa-brands fa-angular', color: 'linear-gradient(90deg, #ef4444, #f97316)' },
    { name: 'TypeScript / JavaScript', percent: 90, level: 'Expert', icon: 'fa-solid fa-code', color: 'linear-gradient(90deg, #8B5CF6, #a78bfa)' },
    { name: 'HTML5 / CSS3 / SCSS', percent: 90, level: 'Expert', icon: 'fa-brands fa-html5', color: 'linear-gradient(90deg, #f97316, #fbbf24)' },
    { name: 'Next.js', percent: 80, level: 'Advanced', icon: '', color: 'linear-gradient(90deg, #22D3EE, #6ee7b7)' },
    { name: 'RESTful APIs', percent: 100, level: 'Expert', icon: 'fa-solid fa-plug', color: 'linear-gradient(90deg, #34d399, #22D3EE)' },
    { name: 'Kendo UI / Telerik', percent: 85, level: 'Advanced', icon: '', color: 'linear-gradient(90deg, #6366f1, #8B5CF6)' },
    { name: 'Unit Testing (Jasmine/Karma)', percent: 80, level: 'Advanced', icon: 'fa-solid fa-vial', color: 'linear-gradient(90deg, #f43f5e, #ec4899)' },
    { name: 'Node.js / Express.js', percent: 70, level: 'Intermediate', icon: 'fa-brands fa-node-js', color: 'linear-gradient(90deg, #22c55e, #16a34a)' },
  ];


}
