// import { createRouter, createWebHistory } from 'vue-router';
// import Home from '../views/Home.vue';
// import About from '../views/About.vue';
// import dataStore from '../views/dataStore/index.vue';
// import drugInteraction from '../views/dataStore/drugInteraction.vue'
// import offLabel from '../views/dataStore/offLabel.vue'
// import pharmacyQuery from '../views/dataStore/pharmacyQuery.vue'
// import Distribution from '../views/Distribution/index.vue'
// import damageRegistration from '../views/Distribution/damageRegistration.vue'
// import ExpirationMaintenance from '../views/Distribution/ExpirationMaintenance.vue'
// import Dispensing from '../views/Dispensing/index.vue'
// import ExternalError from '../views/Dispensing/ExternalError.vue'
// import InternalError from '../views/Dispensing/InternalError.vue'



// const routes = [
//   {
//     path: '/',
//     name: 'Home',
//     component: Home
//   },
//   {
//     path: '/about',
//     name: 'About',
//     component: About
//   },
//   {
//     path: '/dataStore',
//     name: 'dataStore',
//     component: dataStore,
//     children: [
//       {
//         path: 'drugInteraction',
//         name: 'drugInteraction',
//         component: drugInteraction
//       },
//       {
//         path: 'offLabel',
//         name: 'offLabel',
//         component: offLabel
//       },
//       {
//         path: 'pharmacyQuery',
//         name: 'pharmacyQuery',
//         component: pharmacyQuery
//       },
//     ]
//   },
//   {
//     path: '/Distribution',
//     name: 'Distribution',
//     component: Distribution,
//     children: [
//       {
//         path: 'damageRegistration',
//         name: 'damageRegistration',
//         component: damageRegistration
//       },
//       {
//         path: 'ExpirationMaintenance',
//         name: 'ExpirationMaintenance',
//         component: ExpirationMaintenance
//       },

//     ]
//   },
//   {
//     path: '/Dispensing',
//     name: 'Dispensing',
//     component: Dispensing,
//     children: [
//       {
//         path: 'ExternalError',
//         name: 'ExternalError',
//         component: ExternalError
//       },
//       {
//         path: 'InternalError',
//         name: 'InternalError',
//         component: InternalError
//       },

//     ]
//   },

// ];

// const router = createRouter({
//   history: createWebHistory(),
//   routes
// });

// export default router;

//第二种
import { createRouter, createWebHistory } from 'vue-router';
import homeRoutes from './routes/Home.js';
import aboutRoutes from './routes/About.js';
import dataStoreRoutes from './routes/dataStore.js';
import distributionRoutes from './routes/Distribution.js';
import dispensingRoutes from './routes/Dispensing.js';
import DrugInventoryRoutes from './routes/DrugInventory.js';

const routes = [
  ...homeRoutes,
  ...aboutRoutes,
  ...dataStoreRoutes,
  ...distributionRoutes,
  ...dispensingRoutes,
  ...DrugInventoryRoutes
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

export default router; 

