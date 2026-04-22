import { defineStore } from 'pinia';

export const useLinkStore = defineStore('linkStore', {
  state: () => ({
    quickLinks: [
      { id: 7, link: '/dispensing/internalError', label: '内部错误' },
      { id: 4, link: '/distribution/damageRegistration', label: '损坏登记' },
    ],
    dataStoreLinks: [
      { id: 1, link: '/dataStore/drugInteraction', label: '药物配伍禁忌' },
      { id: 2, link: '/dataStore/offLabel', label: '超说明书用药备案' },
      { id: 3, link: '/dataStore/pharmacyQuery', label: '用药咨询' },
      { id: 8, link: '/dataStore/clinicalProblem', label: '临床问题记录' },
    ],
    distributionLinks: [
      { id: 4, link: '/distribution/damageRegistration', label: '损坏登记' },
      { id: 5, link: '/distribution/expirationMaintenance', label: '过期维护' }
    ],
    dispensingLinks: [

      { id: 7, link: '/dispensing/internalError', label: '内部错误' },
      { id: 6, link: '/dispensing/externalError', label: '外部错误' },
    ]
  }),
  actions: {
    updateDataStoreLinks(newLinks) {
      this.dataStoreLinks = newLinks;
    },
    updateDistributionLinks(newLinks) {
      this.distributionLinks = newLinks;
    },
    updateDispensingLinks(newLinks) {
      this.dispensingLinks = newLinks;
    },
    addLinkToDataStore(newLink) {
      this.dataStoreLinks.push(newLink);
    },
    addLinkToDistribution(newLink) {
      this.distributionLinks.push(newLink);
    },
    addLinkToDispensing(newLink) {
      this.dispensingLinks.push(newLink);
    },
    updateLinkInDataStore(updatedLink) {
      const index = this.dataStoreLinks.findIndex(link => link.id === updatedLink.id);
      if (index !== -1) {
        this.dataStoreLinks[index] = updatedLink;
      }
    },
    updateLinkInDistribution(updatedLink) {
      const index = this.distributionLinks.findIndex(link => link.id === updatedLink.id);
      if (index !== -1) {
        this.distributionLinks[index] = updatedLink;
      }
    },
    updateLinkInDispensing(updatedLink) {
      const index = this.dispensingLinks.findIndex(link => link.id === updatedLink.id);
      if (index !== -1) {
        this.dispensingLinks[index] = updatedLink;
      }
    },
    removeLinkFromDataStore(id) {
      this.dataStoreLinks = this.dataStoreLinks.filter(link => link.id !== id);
    },
    removeLinkFromDistribution(id) {
      this.distributionLinks = this.distributionLinks.filter(link => link.id !== id);
    },
    removeLinkFromDispensing(id) {
      this.dispensingLinks = this.dispensingLinks.filter(link => link.id !== id);
    }
  }
});
