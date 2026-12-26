import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { StartupStore } from '../../core/startup/startup.store';
import { toDefaultListQuery, toListParams } from './data-access/request-list-query';

/** Opening the list without any choices applies the user's saved ones. */
export const listDefaultsGuard: CanActivateFn = (route) => {
  if (route.queryParamMap.keys.length > 0) return true;
  const { preferences } = inject(StartupStore).loaded();
  return inject(Router).createUrlTree(['/requests'], {
    queryParams: toListParams(toDefaultListQuery(preferences)),
  });
};
