const express = require('express');
const { body, query, validationResult } = require('express-validator');
const Lead = require('../models/Lead');
const Note = require('../models/Note');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

// All lead routes require authentication
router.use(protect);

// GET /api/leads  — list with filtering, sorting, pagination
router.get('/', async (req, res, next) => {
  try {
    const {
      status,
      source,
      priority,
      assignedTo,
      search,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (source) filter.source = source;
    if (priority) filter.priority = priority;
    if (assignedTo) filter.assignedTo = assignedTo;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const [leads, total] = await Promise.all([
      Lead.find(filter)
        .populate('assignedTo', 'name email')
        .populate('createdBy', 'name email')
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit)),
      Lead.countDocuments(filter),
    ]);

    res.json({
      leads,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/leads/stats  — dashboard stats
router.get('/stats', async (req, res, next) => {
  try {
    const [statusCounts, sourceCounts, recentLeads] = await Promise.all([
      Lead.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Lead.aggregate([
        { $group: { _id: '$source', count: { $sum: 1 } } },
      ]),
      Lead.countDocuments({
        createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
      }),
    ]);

    const stats = {
      byStatus: statusCounts.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), {}),
      bySource: sourceCounts.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), {}),
      newThisWeek: recentLeads,
      total: await Lead.countDocuments(),
    };

    res.json({ stats });
  } catch (err) {
    next(err);
  }
});

// GET /api/leads/:id
router.get('/:id', async (req, res, next) => {
  try {
    const lead = await Lead.findById(req.params.id)
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email')
      .populate({
        path: 'notes',
        populate: { path: 'createdBy', select: 'name email' },
        options: { sort: { createdAt: -1 } },
      });

    if (!lead) {
      return res.status(404).json({ error: 'Lead not found.' });
    }

    res.json({ lead });
  } catch (err) {
    next(err);
  }
});

// POST /api/leads
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('phone').optional().trim(),
    body('company').optional().trim(),
    body('source')
      .optional()
      .isIn(['website', 'referral', 'social_media', 'email_campaign', 'cold_call', 'other']),
    body('priority').optional().isIn(['low', 'medium', 'high']),
    body('message').optional().trim(),
    body('followUpDate').optional().isISO8601().withMessage('Invalid date format'),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const lead = await Lead.create({
        ...req.body,
        createdBy: req.user._id,
      });

      await lead.populate('createdBy', 'name email');
      res.status(201).json({ lead });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/leads/:id
router.patch(
  '/:id',
  [
    body('name').optional().trim().notEmpty(),
    body('email').optional().isEmail().normalizeEmail(),
    body('status')
      .optional()
      .isIn(['new', 'contacted', 'qualified', 'converted', 'lost']),
    body('priority').optional().isIn(['low', 'medium', 'high']),
    body('source')
      .optional()
      .isIn(['website', 'referral', 'social_media', 'email_campaign', 'cold_call', 'other']),
    body('followUpDate').optional().isISO8601(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const lead = await Lead.findByIdAndUpdate(
        req.params.id,
        { $set: req.body },
        { new: true, runValidators: true }
      )
        .populate('assignedTo', 'name email')
        .populate('createdBy', 'name email');

      if (!lead) {
        return res.status(404).json({ error: 'Lead not found.' });
      }

      res.json({ lead });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/leads/:id  (admin only)
router.delete('/:id', adminOnly, async (req, res, next) => {
  try {
    const lead = await Lead.findByIdAndDelete(req.params.id);
    if (!lead) {
      return res.status(404).json({ error: 'Lead not found.' });
    }

    // Delete associated notes
    await Note.deleteMany({ lead: req.params.id });

    res.json({ message: 'Lead deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
