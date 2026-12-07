const { createFirestoreModel } = require('../config/firestoreModel');

const DiscussionReply = createFirestoreModel('discussionReplies');

module.exports = DiscussionReply;
