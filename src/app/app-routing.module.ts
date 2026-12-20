import { NgModule } from '@angular/core';
import { CanActivateFn, RouterModule, Routes } from '@angular/router';
import { ProfileComponent } from './profile/profile.component';

function redirectToStaticHtml(targetPath: string): CanActivateFn {
  return () => {
    if (typeof window !== 'undefined') {
      window.location.replace(targetPath);
    }
    return false;
  };
}

const routes: Routes = [
  {
    path: '',
    component: ProfileComponent
  },
  {
    path: 'seo',
    component: ProfileComponent,
    canActivate: [redirectToStaticHtml('/seo.html')]
  },
  {
    path: 'privacy',
    component: ProfileComponent,
    canActivate: [redirectToStaticHtml('/privacy.html')]
  },
  {
    path: 'npm/next-server-api-debugger',
    component: ProfileComponent,
    canActivate: [redirectToStaticHtml('/npm/next-server-api-debugger.html')]
  },
  {
    path: 'insights/nextjs-server-api-debugging',
    component: ProfileComponent,
    canActivate: [redirectToStaticHtml('/insights/nextjs-server-api-debugging.html')]
  },
  {
    path: '**',
    redirectTo: ''
  }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
