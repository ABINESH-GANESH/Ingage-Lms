const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Course = require('../models/Course');
const User = require('../models/User');

// @desc    Get assignments for a course
// @route   GET /api/assignments/course/:courseId
// @access  Private
exports.getCourseAssignments = async (req, res, next) => {
  try {
    const assignments = await Assignment.find({ course: req.params.courseId })
      .populate('instructor', 'name avatar')
      .sort({ createdAt: 1 });

    // Attach student's submission status if user is student
    const result = await Promise.all(
      assignments.map(async (a) => {
        let mySubmission = null;
        if (req.user) {
          mySubmission = await Submission.findOne({
            assignment: a._id,
            student: req.user._id,
          }).sort({ attemptNumber: -1 });
        }

        return {
          id: a._id,
          _id: a._id,
          title: a.title,
          description: a.description,
          instructions: a.instructions,
          attachments: a.attachments,
          allowedFileTypes: a.allowedFileTypes,
          totalMarks: a.totalMarks,
          passingMarks: a.passingMarks,
          deadline: a.deadline,
          resubmissionAllowed: a.resubmissionAllowed,
          mySubmission: mySubmission
            ? {
                id: mySubmission._id,
                status: mySubmission.status,
                marks: mySubmission.marks,
                feedback: mySubmission.feedback,
                fileUrl: mySubmission.fileUrl,
                fileName: mySubmission.fileName,
                submittedAt: mySubmission.submittedAt,
                attemptNumber: mySubmission.attemptNumber,
              }
            : null,
        };
      })
    );

    res.status(200).json({
      success: true,
      count: result.length,
      assignments: result,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit assignment
// @route   POST /api/assignments/:id/submit
// @access  Private (Student)
exports.submitAssignment = async (req, res, next) => {
  try {
    const assignmentId = req.params.id;
    const { notes, fileUrl, fileName } = req.body;

    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found' });
    }

    // Check if previous submission exists
    const previousSubmission = await Submission.findOne({
      assignment: assignmentId,
      student: req.user._id,
    }).sort({ attemptNumber: -1 });

    if (previousSubmission) {
      if (
        previousSubmission.status === 'Evaluated' &&
        !assignment.resubmissionAllowed
      ) {
        return res.status(400).json({
          success: false,
          message: 'This assignment has already been evaluated and resubmissions are closed.',
        });
      }
    }

    let uploadedFile = fileUrl;
    if (req.file) {
      try {
        const { uploadRawFile } = require('../services/cloudinaryService');
        const cloudRes = await uploadRawFile(req.file.path, { folder: 'ingage_lms/submissions' });
        if (cloudRes?.secure_url) {
          uploadedFile = cloudRes.secure_url;
        } else {
          uploadedFile = `/uploads/submissions/${req.file.filename}`;
        }
      } catch (err) {
        console.warn('Cloudinary submission upload fallback to local:', err.message);
        uploadedFile = `/uploads/submissions/${req.file.filename}`;
      }
    }

    if (!uploadedFile) {
      return res.status(400).json({
        success: false,
        message: 'Please attach or provide your submission file',
      });
    }

    const submission = await Submission.create({
      assignment: assignmentId,
      student: req.user._id,
      course: assignment.course,
      fileUrl: uploadedFile,
      fileName: fileName || (req.file ? req.file.originalname : 'submission-doc'),
      notes: notes || '',
      status: 'Submitted',
      attemptNumber: previousSubmission ? previousSubmission.attemptNumber + 1 : 1,
    });

    // Award 30 XP on first submission
    const isFirstCompletion = !previousSubmission;
    const awardedXp = isFirstCompletion ? 30 : 0;
    if (isFirstCompletion) {
      await User.findByIdAndUpdate(req.user._id, { $inc: { xp: awardedXp } });
    }

    res.status(201).json({
      success: true,
      message: 'Assignment submitted successfully',
      isFirstCompletion,
      awardedXp,
      submission,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Instructor grades submission
// @route   PUT /api/submissions/:id/grade
// @access  Private (Instructor / Admin)
exports.gradeSubmission = async (req, res, next) => {
  try {
    const { marks, feedback, status } = req.body;
    const submission = await Submission.findById(req.params.id);

    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found' });
    }

    submission.marks = Number(marks);
    submission.feedback = feedback || '';
    submission.status = status || 'Evaluated';
    submission.evaluatedBy = req.user._id;
    submission.evaluatedAt = new Date();

    await submission.save();

    res.status(200).json({
      success: true,
      message: 'Submission graded successfully',
      submission,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create assignment
// @route   POST /api/assignments
// @access  Private (Instructor / Admin)
exports.createAssignment = async (req, res, next) => {
  try {
    const {
      courseId,
      title,
      description,
      instructions,
      totalMarks,
      passingMarks,
      deadline,
      allowedFileTypes,
    } = req.body;

    if (!courseId || !title || !description) {
      return res.status(400).json({
        success: false,
        message: 'Please provide courseId, title and description',
      });
    }

    const assignment = await Assignment.create({
      course: courseId,
      instructor: req.user._id,
      title,
      description,
      instructions: instructions || '',
      totalMarks: Number(totalMarks) || 100,
      passingMarks: Number(passingMarks) || 40,
      deadline: deadline ? new Date(deadline) : null,
      allowedFileTypes: allowedFileTypes || ['pdf', 'zip', 'docx'],
    });

    res.status(201).json({
      success: true,
      message: 'Assignment created successfully',
      assignment,
    });
  } catch (error) {
    next(error);
  }
};

