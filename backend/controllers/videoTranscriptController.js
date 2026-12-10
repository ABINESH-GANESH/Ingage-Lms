const Activity = require('../models/Activity');
const {
  normalizeTranscriptCues,
  toLegacyTranscripts,
  extractCuesFromActivity,
  cuesToWebVtt,
  parseSubtitleContent,
} = require('../utils/transcriptUtils');
const {
  generateTranscriptFromVideoSource,
  generateAndSaveTranscriptForActivity,
} = require('../services/transcriptService');

function deriveTranscriptStatus(activity, cues) {
  if (activity?.transcriptStatus) {
    return activity.transcriptStatus;
  }
  return Array.isArray(cues) && cues.length > 0 ? 'completed' : 'pending';
}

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
    if (req.query.includeMeta === '1' || req.query.includeMeta === 'true') {
      return res.status(200).json({
        success: true,
        videoId: String(activity._id || activity.id),
        transcriptStatus: deriveTranscriptStatus(activity, cues),
        transcriptError: activity.transcriptError || '',
        transcriptUpdatedAt: activity.transcriptUpdatedAt || activity.updatedAt || null,
        transcript: cues,
      });
    }
    return res.status(200).json(cues);
  } catch (error) {
    next(error);
  }
};

// @desc    Replace/save transcript cues for a video activity (admin/instructor)
// @route   PUT /api/videos/:id/transcript
// @access  Private (Admin / Instructor)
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
    const nowIso = new Date().toISOString();
    activity.transcript = sortedCues;
    activity.transcripts = toLegacyTranscripts(sortedCues);
    activity.transcriptStatus = sortedCues.length > 0 ? 'completed' : 'pending';
    activity.transcriptError = '';
    activity.transcriptUpdatedAt = nowIso;
    activity.updatedAt = nowIso;
    await activity.save();

    return res.status(200).json({
      success: true,
      videoId: String(activity._id || activity.id),
      transcriptStatus: activity.transcriptStatus,
      transcriptUpdatedAt: nowIso,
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

// @desc    Import and parse an uploaded .vtt or .srt file into video transcript cues
// @route   POST /api/videos/:id/transcript/import
// @access  Private (Admin / Instructor)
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

    const nowIso = new Date().toISOString();
    activity.transcript = cues;
    activity.transcripts = toLegacyTranscripts(cues);
    activity.transcriptStatus = 'completed';
    activity.transcriptError = '';
    activity.transcriptUpdatedAt = nowIso;
    activity.updatedAt = nowIso;
    await activity.save();

    return res.status(200).json({
      success: true,
      videoId: String(activity._id || activity.id),
      transcriptStatus: 'completed',
      transcriptUpdatedAt: nowIso,
      count: cues.length,
      transcript: cues,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Automatically generate speech-to-text transcript for an existing video activity & save in Firestore
// @route   POST /api/videos/:id/transcript/generate
// @access  Private (Admin / Instructor)
exports.generateVideoTranscript = async (req, res, next) => {
  try {
    const activity = await Activity.findById(req.params.id);
    if (!activity) {
      return res.status(404).json({
        success: false,
        message: 'Video activity not found',
      });
    }

    const videoUrl = req.body?.videoUrl || activity.videoUrl;
    const videoType = req.body?.videoType || activity.videoType || 'youtube';

    const result = await generateAndSaveTranscriptForActivity(activity, {
      videoUrl,
      videoType,
    });

    return res.status(200).json({
      success: true,
      videoId: String(activity._id || activity.id),
      transcriptStatus: result.transcriptStatus,
      transcriptUpdatedAt: result.transcriptUpdatedAt,
      count: result.transcript.length,
      transcript: result.transcript,
    });
  } catch (error) {
    if (error.statusCode && error.statusCode < 500) {
      return res.status(error.statusCode).json({
        success: false,
        transcriptStatus: 'failed',
        message: error.message,
      });
    }
    return res.status(502).json({
      success: false,
      transcriptStatus: 'failed',
      message: error.message || 'Automatic transcript generation failed.',
    });
  }
};

// @desc    Generate speech-to-text transcript preview from video URL before saving an activity
// @route   POST /api/videos/transcript/generate-preview
// @access  Private (Admin / Instructor)
exports.generatePreviewTranscript = async (req, res, next) => {
  try {
    const { videoUrl, videoType } = req.body || {};
    const segments = await generateTranscriptFromVideoSource({ videoUrl, videoType });

    return res.status(200).json({
      success: true,
      transcriptStatus: 'completed',
      count: segments.length,
      transcript: segments,
    });
  } catch (error) {
    if (error.statusCode && error.statusCode < 500) {
      return res.status(error.statusCode).json({
        success: false,
        transcriptStatus: 'failed',
        message: error.message,
      });
    }
    return res.status(502).json({
      success: false,
      transcriptStatus: 'failed',
      message: error.message || 'Automatic transcript generation failed.',
    });
  }
};
