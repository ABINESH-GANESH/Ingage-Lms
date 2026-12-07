const { createFirestoreModel } = require('../config/firestoreModel');

const DomainFlowConfig = createFirestoreModel('domain_flow_config');

module.exports = DomainFlowConfig;
