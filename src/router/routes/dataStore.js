import dataStore from '@/views/dataStore/index.vue';
import drugInteraction from '@/views/dataStore/drugInteraction.vue';
import offLabel from '@/views/dataStore/offLabel.vue';
import pharmacyQuery from '@/views/dataStore/pharmacyQuery.vue';
import clinicalProblem from '@/views/dataStore/clinicalProblem.vue';

const dataStoreRoutes = [
  {
    path: '/dataStore',
    name: 'dataStore',
    component: dataStore,
    children: [
      {
        path: 'drugInteraction',
        name: 'drugInteraction',
        component: drugInteraction
      },
      {
        path: 'offLabel',
        name: 'offLabel',
        component: offLabel
      },
      {
        path: 'pharmacyQuery',
        name: 'pharmacyQuery',
        component: pharmacyQuery
      },
      {
        path: 'clinicalProblem',
        name: 'clinicalProblem',
        component: clinicalProblem
      },
    ]
  }
];

export default dataStoreRoutes;
