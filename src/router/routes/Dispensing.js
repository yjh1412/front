import Dispensing from '@/views/Dispensing/index.vue';
import ExternalError from '@/views/Dispensing/ExternalError.vue';
import InternalError from '@/views/Dispensing/InternalError.vue';

const dispensingRoutes = [
  {
    path: '/Dispensing',
    name: 'Dispensing',
    component: Dispensing,
    children: [
      {
        path: 'ExternalError',
        name: 'ExternalError',
        component: ExternalError
      },
      {
        path: 'InternalError',
        name: 'InternalError',
        component: InternalError
      }
    ]
  }
];

export default dispensingRoutes;
