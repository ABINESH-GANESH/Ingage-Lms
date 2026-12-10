const crypto = require('crypto');
const Payment = require('../models/Payment');
const Coupon = require('../models/Coupon');
const Course = require('../models/Course');
const Career = require('../models/Career');
const Enrollment = require('../models/Enrollment');
const Activity = require('../models/Activity');
const { razorpay, key_id, key_secret } = require('../config/razorpay');

// @desc    Validate coupon code
// @route   POST /api/payments/coupon/validate (or /api/discounts/validate)
// @access  Private / Public
exports.validateCoupon = async (req, res, next) => {
  try {
    const { code, couponCode, courseId, amount } = req.body;
    const rawCode = code || couponCode;

    if (!rawCode) {
      return res.status(400).json({ success: false, valid: false, message: 'Please enter a coupon code' });
    }

    const cleanCode = String(rawCode).trim().toUpperCase();
    const coupon = await Coupon.findOne({
      code: cleanCode,
      isActive: true,
    });

    if (!coupon) {
      return res.status(404).json({ success: false, valid: false, message: 'Invalid or expired coupon code' });
    }

    if (coupon.expiresAt && new Date() > new Date(coupon.expiresAt)) {
      return res.status(400).json({ success: false, valid: false, message: 'This coupon has expired' });
    }

    if (coupon.usageLimit && coupon.usageCount >= coupon.usageLimit) {
      return res.status(400).json({ success: false, valid: false, message: 'Coupon usage limit has been reached' });
    }

    const baseAmount = Number(amount) || 0;
    if (coupon.minPurchaseAmount && baseAmount < coupon.minPurchaseAmount) {
      return res.status(400).json({
        success: false,
        valid: false,
        message: `Minimum purchase amount of ₹${coupon.minPurchaseAmount} required for this coupon`,
      });
    }

    let discount = 0;
    if (coupon.discountType === 'percentage') {
      discount = (baseAmount * coupon.discountValue) / 100;
      if (coupon.maxDiscountAmount && discount > coupon.maxDiscountAmount) {
        discount = coupon.maxDiscountAmount;
      }
    } else {
      discount = coupon.discountValue;
    }

    discount = Math.min(discount, baseAmount);
    const finalAmount = Math.max(0, baseAmount - discount);

    res.status(200).json({
      success: true,
      valid: true,
      code: coupon.code,
      couponCode: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      discountAmount: Math.round(discount),
      finalAmount: Math.round(finalAmount),
      message: `Coupon applied: ₹${Math.round(discount)} discount!`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create Razorpay payment order for course
// @route   POST /api/payments/create-order (or /api/payments/order)
// @access  Private
exports.createOrder = async (req, res, next) => {
  try {
    const { courseId, couponCode } = req.body;
    const userId = req.user._id;

    if (!courseId) {
      return res.status(400).json({ success: false, message: 'Please provide courseId' });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    // Check if already enrolled
    const existingEnrollment = await Enrollment.findOne({ student: userId, course: courseId });
    if (existingEnrollment) {
      return res.status(400).json({
        success: false,
        message: 'You are already enrolled in this course',
      });
    }

    let finalAmount = course.isFree ? 0 : (course.discountPrice || course.price || 0);
    let discountAmount = 0;
    let appliedCoupon = null;

    if (couponCode && finalAmount > 0) {
      const coupon = await Coupon.findOne({
        code: couponCode.trim().toUpperCase(),
        isActive: true,
      });

      if (coupon && (!coupon.expiresAt || new Date() <= new Date(coupon.expiresAt))) {
        if (coupon.discountType === 'percentage') {
          discountAmount = (finalAmount * coupon.discountValue) / 100;
        } else {
          discountAmount = coupon.discountValue;
        }
        discountAmount = Math.min(discountAmount, finalAmount);
        finalAmount = Math.max(0, finalAmount - discountAmount);
        appliedCoupon = coupon._id;
      }
    }

    const orderNumber = 'ORD-' + Date.now() + '-' + Math.floor(Math.random() * 1000);

    // Free Course: Instant Enrollment Provisioning
    if (finalAmount === 0 || course.isFree) {
      const totalActivities = await Activity.countDocuments({ courseId: String(courseId), published: true });
      const firstActivity = await Activity.findOne({ courseId: String(courseId) }).sort({ displayOrder: 1 });

      const enrollment = await Enrollment.create({
        student: userId,
        course: courseId,
        totalLessonsCount: totalActivities,
        lastAccessedLesson: firstActivity?._id,
        lastAccessedActivityId: firstActivity?._id,
      });
      await Course.findByIdAndUpdate(courseId, { $inc: { totalEnrolled: 1 } });

      const payment = await Payment.create({
        user: userId,
        course: courseId,
        orderNumber,
        amount: 0,
        discountAmount,
        coupon: appliedCoupon,
        status: 'successful',
        paymentStatus: 'PAID',
        paymentGateway: 'free',
        currency: 'INR',
      });

      return res.status(200).json({
        success: true,
        orderId: payment._id,
        orderNumber,
        razorpayOrderId: 'free_enrollment',
        amount: 0,
        amountInPaise: 0,
        currency: 'INR',
        keyId: key_id,
        courseTitle: course.title,
        courseId: course._id,
        free: true,
        message: 'Successfully enrolled for free!',
        enrollmentId: enrollment._id,
      });
    }

    // Paid Course: Create live Razorpay Order
    const amountInPaise = Math.round(finalAmount * 100);
    const receipt = `rcpt_${Date.now().toString().slice(-8)}`;

    const rzpOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt,
      notes: {
        userId: String(userId),
        courseId: String(courseId),
        courseTitle: course.title ? String(course.title).slice(0, 40) : '',
      },
    });

    const payment = await Payment.create({
      user: userId,
      course: courseId,
      orderNumber,
      amount: finalAmount,
      discountAmount,
      coupon: appliedCoupon,
      status: 'pending',
      paymentStatus: 'PENDING',
      paymentGateway: 'razorpay',
      razorpayOrderId: rzpOrder.id,
      currency: 'INR',
    });

    res.status(200).json({
      success: true,
      orderId: payment._id,
      orderNumber: payment.orderNumber,
      razorpayOrderId: rzpOrder.id,
      amount: finalAmount,
      amountInPaise,
      currency: 'INR',
      keyId: key_id,
      courseTitle: course.title,
      courseId: course._id,
      free: false,
      message: 'Razorpay order created successfully',
    });
  } catch (error) {
    console.error('Razorpay Create Order Error:', error);
    next(error);
  }
};

// @desc    Create Razorpay payment order for career path
// @route   POST /api/orders/career/create (or /api/payments/career/order)
// @access  Private
exports.createCareerOrder = async (req, res, next) => {
  try {
    const { careerId, couponCode } = req.body;
    const userId = req.user._id;

    if (!careerId) {
      return res.status(400).json({ success: false, message: 'Please provide careerId' });
    }

    const career = await Career.findById(careerId) || await Career.findOne({ slug: careerId });
    if (!career) {
      return res.status(404).json({ success: false, message: 'Career path not found' });
    }

    // Check existing enrollment
    const existingEnrollment = await Enrollment.findOne({ student: userId, career: career._id });
    if (existingEnrollment) {
      return res.status(400).json({
        success: false,
        message: 'You are already enrolled in this career path',
      });
    }

    let finalAmount = career.discountPrice || career.price || 4999;
    let discountAmount = 0;
    let appliedCoupon = null;

    if (couponCode && finalAmount > 0) {
      const coupon = await Coupon.findOne({
        code: couponCode.trim().toUpperCase(),
        isActive: true,
      });

      if (coupon && (!coupon.expiresAt || new Date() <= new Date(coupon.expiresAt))) {
        if (coupon.discountType === 'percentage') {
          discountAmount = (finalAmount * coupon.discountValue) / 100;
        } else {
          discountAmount = coupon.discountValue;
        }
        discountAmount = Math.min(discountAmount, finalAmount);
        finalAmount = Math.max(0, finalAmount - discountAmount);
        appliedCoupon = coupon._id;
      }
    }

    const orderNumber = 'ORD-CAR-' + Date.now() + '-' + Math.floor(Math.random() * 1000);

    if (finalAmount === 0) {
      const enrollment = await Enrollment.create({
        student: userId,
        career: career._id,
        isCareerPath: true,
        status: 'ACTIVE',
        enrolledAt: new Date().toISOString(),
      });

      return res.status(200).json({
        success: true,
        orderId: enrollment._id,
        orderNumber,
        razorpayOrderId: 'free_career_enrollment',
        amount: 0,
        amountInPaise: 0,
        currency: 'INR',
        keyId: key_id,
        careerTitle: career.title,
        careerId: career._id,
        itemType: 'CAREER_PATH',
        free: true,
        message: 'Enrolled in career path for free!',
      });
    }

    const amountInPaise = Math.round(finalAmount * 100);
    const receipt = `rcpt_car_${Date.now().toString().slice(-8)}`;

    const rzpOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt,
      notes: {
        userId: String(userId),
        careerId: String(career._id),
        careerTitle: career.title ? String(career.title).slice(0, 40) : '',
      },
    });

    const payment = await Payment.create({
      user: userId,
      career: career._id,
      orderNumber,
      amount: finalAmount,
      discountAmount,
      coupon: appliedCoupon,
      status: 'pending',
      paymentStatus: 'PENDING',
      paymentGateway: 'razorpay',
      razorpayOrderId: rzpOrder.id,
      currency: 'INR',
    });

    res.status(200).json({
      success: true,
      orderId: payment._id,
      orderNumber: payment.orderNumber,
      razorpayOrderId: rzpOrder.id,
      amount: finalAmount,
      amountInPaise,
      currency: 'INR',
      keyId: key_id,
      careerTitle: career.title,
      careerId: career._id,
      itemType: 'CAREER_PATH',
      free: false,
      message: 'Career path order created successfully',
    });
  } catch (error) {
    console.error('Razorpay Create Career Order Error:', error);
    next(error);
  }
};

// @desc    Verify Razorpay payment signature & provision access
// @route   POST /api/payments/verify (or /api/payment/verify)
// @access  Private
exports.verifyPayment = async (req, res, next) => {
  try {
    const {
      razorpay_payment_id,
      razorpay_order_id,
      razorpay_signature,
      courseId,
      careerId,
      orderNumber,
    } = req.body;
    const userId = req.user._id;

    if (!razorpay_order_id && !orderNumber) {
      return res.status(400).json({
        success: false,
        message: 'Missing order reference (razorpay_order_id or orderNumber required)',
      });
    }

    // Verify Razorpay HMAC SHA-256 signature
    if (razorpay_order_id && razorpay_payment_id && razorpay_signature) {
      const generatedSignature = crypto
        .createHmac('sha256', key_secret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');

      if (generatedSignature !== razorpay_signature) {
        console.warn('Razorpay signature mismatch:', {
          generated: generatedSignature,
          received: razorpay_signature,
        });
        return res.status(400).json({
          success: false,
          message: 'Payment verification failed: Invalid signature',
        });
      }
    }

    // Locate payment record in Firestore
    let payment = null;
    if (razorpay_order_id) {
      payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
    }
    if (!payment && orderNumber) {
      payment = await Payment.findOne({ orderNumber, user: userId });
    }
    if (!payment && courseId) {
      payment = await Payment.findOne({ course: courseId, user: userId }).sort({ createdAt: -1 });
    }
    if (!payment && careerId) {
      payment = await Payment.findOne({ career: careerId, user: userId }).sort({ createdAt: -1 });
    }

    const paymentNumber = 'PAY-' + Date.now() + '-' + Math.floor(Math.random() * 1000);

    if (payment) {
      payment.status = 'successful';
      payment.paymentStatus = 'PAID';
      payment.razorpayPaymentId = razorpay_payment_id || payment.razorpayPaymentId || '';
      payment.razorpaySignature = razorpay_signature || payment.razorpaySignature || '';
      payment.paymentNumber = paymentNumber;
      await payment.save();

      if (payment.coupon) {
        await Coupon.findByIdAndUpdate(payment.coupon, { $inc: { usageCount: 1 } });
      }
    }

    const targetCourseId = (payment && payment.course) || courseId;
    const targetCareerId = (payment && payment.career) || careerId;

    let enrollment = null;

    // 1. Course Enrollment Provisioning
    if (targetCourseId) {
      enrollment = await Enrollment.findOne({ student: userId, course: targetCourseId });
      if (!enrollment) {
        const totalActivities = await Activity.countDocuments({ courseId: String(targetCourseId), published: true });
        const firstActivity = await Activity.findOne({ courseId: String(targetCourseId) }).sort({ displayOrder: 1 });

        enrollment = await Enrollment.create({
          student: userId,
          course: targetCourseId,
          totalLessonsCount: totalActivities,
          lastAccessedLesson: firstActivity?._id,
          lastAccessedActivityId: firstActivity?._id,
          enrolledAt: new Date().toISOString(),
          status: 'ACTIVE',
        });

        await Course.findByIdAndUpdate(targetCourseId, { $inc: { totalEnrolled: 1 } });
      }
    }

    // 2. Career Path Enrollment Provisioning
    if (targetCareerId) {
      let careerEnrollment = await Enrollment.findOne({ student: userId, career: targetCareerId });
      if (!careerEnrollment) {
        careerEnrollment = await Enrollment.create({
          student: userId,
          career: targetCareerId,
          isCareerPath: true,
          status: 'ACTIVE',
          enrolledAt: new Date().toISOString(),
        });
      }

      // Automatically enroll in all courses belonging to this career path
      const careerDoc = await Career.findById(targetCareerId);
      if (careerDoc) {
        const careerCourseRefs = [
          ...(Array.isArray(careerDoc.courses) ? careerDoc.courses : []),
          ...(Array.isArray(careerDoc.assignedCourses) ? careerDoc.assignedCourses : []),
        ];
        const enrolledSet = new Set();
        for (const cid of careerCourseRefs) {
          const courseRefId = String(typeof cid === 'object' ? (cid.courseId || cid.id || cid._id) : cid || '');
          if (!courseRefId || enrolledSet.has(courseRefId)) continue;
          enrolledSet.add(courseRefId);
          const hasCourse = await Enrollment.findOne({
            $or: [
              { student: userId, course: courseRefId },
              { user: userId, course: courseRefId },
            ],
          });
          if (!hasCourse) {
            const totalActivities = await Activity.countDocuments({ courseId: String(courseRefId), published: true });
            await Enrollment.create({
              student: userId,
              course: courseRefId,
              totalLessonsCount: totalActivities,
              enrolledAt: new Date().toISOString(),
              careerPathId: targetCareerId,
              status: 'ACTIVE',
            });
            await Course.findByIdAndUpdate(courseRefId, { $inc: { totalEnrolled: 1 } });
          }
        }
      }
      if (!enrollment) enrollment = careerEnrollment;
    }

    res.status(200).json({
      success: true,
      message: 'Payment verified and access granted successfully!',
      orderNumber: (payment && payment.orderNumber) || orderNumber || 'ORD-CONFIRMED',
      paymentNumber: (payment && payment.paymentNumber) || paymentNumber,
      courseId: targetCourseId,
      careerId: targetCareerId,
      enrollmentId: enrollment?._id,
    });
  } catch (error) {
    console.error('Verify Payment Error:', error);
    next(error);
  }
};

// @desc    Get user payment history
// @route   GET /api/payments/my-payments
// @access  Private
exports.getMyPayments = async (req, res, next) => {
  try {
    const rawPayments = await Payment.find({ user: req.user._id })
      .populate('course', 'title thumbnail categoryName')
      .populate('career', 'title')
      .sort({ createdAt: -1 });

    const formatted = rawPayments.map((p) => {
      const courseTitle = p.course?.title || (p.career?.title ? `${p.career.title} (Career Track)` : 'Course Enrollment');
      return {
        id: p._id,
        _id: p._id,
        paymentNumber: p.paymentNumber || p.orderNumber || `PAY-${p._id}`,
        orderNumber: p.orderNumber || `ORD-${p._id}`,
        razorpayPaymentId: p.razorpayPaymentId || '',
        courseId: p.course?._id || p.course || null,
        courseName: courseTitle,
        amount: p.amount || 0,
        discount: p.discountAmount || 0,
        finalAmount: p.amount || 0,
        currency: p.currency || 'INR',
        paymentStatus: p.status === 'successful' ? 'PAID' : (p.status?.toUpperCase() || 'PENDING'),
        status: p.status || 'successful',
        paymentDate: p.createdAt || new Date().toISOString(),
      };
    });

    // Match both direct array expected by paymentApi.ts and object expected by admin
    if (req.originalUrl && req.originalUrl.includes('my-payments')) {
      return res.status(200).json(formatted);
    }

    res.status(200).json({
      success: true,
      count: formatted.length,
      payments: formatted,
      data: formatted,
    });
  } catch (error) {
    next(error);
  }
};
