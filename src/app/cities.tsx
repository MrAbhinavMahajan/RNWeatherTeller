import { lazy, Suspense } from 'react';

const CitySheet = lazy(() =>
  import('@features/locations/CitySheet').then((module) => ({ default: module.CitySheet })),
);

export default function CitiesRoute() {
  return (
    <Suspense>
      <CitySheet />
    </Suspense>
  );
}
