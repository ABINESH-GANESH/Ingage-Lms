const Discussion = require('../models/Discussion');
const DiscussionReply = require('../models/DiscussionReply');

// @desc    Get course discussions
// @route   GET /api/discussions/course/:courseId
// @access  Public
exports.getCourseDiscussions = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const { lessonId } = req.query;

    const query = { course: courseId };
    if (lessonId) query.lesson = lessonId;

    const discussions = await Discussion.find(query)
      .populate('user', 'name avatar role')
      .sort({ isPinned: -1, createdAt: -1 });

    const discussionsWithReplies = await Promise.all(
      discussions.map(async (d) => {
        const replies = await DiscussionReply.find({ discussion: d._id })
          .populate('user', 'name avatar role')
          .sort({ createdAt: 1 });

        return {
          id: d._id,
          _id: d._id,
          title: d.title,
          content: d.content,
          user: d.user,
          lesson: d.lesson,
          isResolved: d.isResolved,
          isPinned: d.isPinned,
          createdAt: d.createdAt,
          replies,
        };
      })
    );

    res.status(200).json({
      success: true,
      count: discussionsWithReplies.length,
      discussions: discussionsWithReplies,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create discussion question
// @route   POST /api/discussions
// @access  Private
exports.createDiscussion = async (req, res, next) => {
  try {
    const { courseId, lessonId, title, content } = req.body;

    if (!courseId || !title || !content) {
      return res.status(400).json({
        success: false,
        message: 'Please provide courseId, question title and content',
      });
    }

    const discussion = await Discussion.create({
      course: courseId,
      lesson: lessonId || null,
      user: req.user._id,
      title,
      content,
    });

    res.status(201).json({
      success: true,
      message: 'Question posted successfully',
      discussion,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reply to discussion
// @route   POST /api/discussions/:id/reply
// @access  Private
exports.replyDiscussion = async (req, res, next) => {
  try {
    const { content } = req.body;
    const discussionId = req.params.id;

    if (!content) {
      return res.status(400).json({ success: false, message: 'Please provide reply text' });
    }

    const discussion = await Discussion.findById(discussionId);
    if (!discussion) {
      return res.status(404).json({ success: false, message: 'Discussion not found' });
    }

    const isInstructorReply =
      req.user.role === 'instructor' || req.user.role === 'admin';

    const reply = await DiscussionReply.create({
      discussion: discussionId,
      user: req.user._id,
      content,
      isInstructorReply,
    });

    await Discussion.findByIdAndUpdate(discussionId, { $inc: { repliesCount: 1 } });

    res.status(201).json({
      success: true,
      message: 'Reply posted successfully',
      reply,
    });
  } catch (error) {
    next(error);
  }
};

