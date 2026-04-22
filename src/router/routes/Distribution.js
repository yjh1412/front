import Distribution from '@/views/Distribution/index.vue';
import damageRegistration from '@/views/Distribution/damageRegistration.vue';
import ExpirationMaintenance from '@/views/Distribution/ExpirationMaintenance.vue';

const distributionRoutes = [
  {
    path: '/Distribution',
    name: 'Distribution',
    component: Distribution,
    children: [
      {
        path: 'damageRegistration',
        name: 'damageRegistration',
        component: damageRegistration
      },
      {
        path: 'ExpirationMaintenance',
        name: 'ExpirationMaintenance',
        component: ExpirationMaintenance
      }
    ]
  }
];

export default distributionRoutes;
