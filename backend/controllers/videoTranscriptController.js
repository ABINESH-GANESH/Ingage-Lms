const Activity = require('../models/Activity');
const {
  normalizeTranscriptCues,
  toLegacyTranscripts,
  extractCuesFromActivity,
  cuesToWebVtt,
  parseSubtitleContent,
} = require('../utils/transcriptUtils');

// @desc    Get synced transcript cues for a video activity
// @route   GET /api/videos/:id/transcript
// @access  Public
exports.getVideoTranscript = async (req, res, next) => {
  try {
    const activity = await Activity.findById(req.params.id);
    if (!activity) {
      return res.status(404).json({
        success: false,
        message: 'Video not found',
      });
    }

    const cues = extractCuesFromActivity(activity);
    return res.status(200).json(cues);
  } catch (error) {
    next(error);
  }
};

// @desc    Replace/save transcript cues for a video activity (admin-only)
// @route   PUT /api/videos/:id/transcript
// @access  Private (Admin)
exports.updateVideoTranscript = async (req, res, next) => {
  try {
    const activity = await Activity.findById(req.params.id);
    if (!activity) {
      return res.status(404).json({
        success: false,
        message: 'Video not found',
      });
    }

    const rawCues = Array.isArray(req.body)
      ? req.body
      : req.body && (req.body.transcript ?? req.body.cues);

    if (!Array.isArray(rawCues)) {
      return res.status(400).json({
        success: false,
        message: 'Request body must contain a transcript array of { start, text } cues.',
      });
    }

    const sortedCues = normalizeTranscriptCues(rawCues, { validationStrict: true });
    activity.transcript = sortedCues;
    activity.transcripts = toLegacyTranscripts(sortedCues);
    await activity.save();

    return res.status(200).json({
      success: true,
      videoId: String(activity._id || activity.id),
      transcript: sortedCues,
    });
  } catch (error) {
    if (error.statusCode === 400) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

// @desc    Serve WebVTT captions generated from stored transcript cues
// @route   GET /api/videos/:id/captions.vtt
// @access  Public
exports.getVideoCaptionsVtt = async (req, res, next) => {
  try {
    const activity = await Activity.findById(req.params.id);
    if (!activity) {
      return res.status(404).type('text/plain').send('Video not found');
    }

    const cues = extractCuesFromActivity(activity);
    const vtt = cuesToWebVtt(cues);

    res.setHeader('Content-Type', 'text/vtt; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    return res.status(200).send(vtt);
  } catch (error) {
    next(error);
  }
};

// @desc    Import and parse an uploaded .vtt or .srt file into video transcript cues (admin-only)
// @route   POST /api/videos/:id/transcript/import
// @access  Private (Admin)
exports.importVideoTranscript = async (req, res, next) => {
  try {
    const activity = await Activity.findById(req.params.id);
    if (!activity) {
      return res.status(404).json({
        success: false,
        message: 'Video not found',
      });
    }

    const uploadedFile = req.file || (Array.isArray(req.files) && req.files[0]);
    if (!uploadedFile || !uploadedFile.buffer) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a .vtt or .srt subtitle file.',
      });
    }

    const rawText = uploadedFile.buffer.toString('utf8');
    const cues = parseSubtitleContent(rawText);

    if (cues.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid subtitle cues could be parsed from the uploaded file.',
      });
    }

    activity.transcript = cues;
    activity.transcripts = toLegacyTranscripts(cues);
    await activity.save();

    return res.status(200).json({
      success: true,
      videoId: String(activity._id || activity.id),
      count: cues.length,
      transcript: cues,
    });
  } catch (error) {
    next(error);
  }
};
