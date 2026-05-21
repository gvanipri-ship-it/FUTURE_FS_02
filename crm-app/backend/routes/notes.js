const express = require('express');
const { body, validationResult } = require('express-validator');
const Note = require('../models/Note');
const Lead = require('../models/Lead');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

// GET /api/notes/lead/:leadId
router.get('/lead/:leadId', async (req, res, next) => {
  try {
    const notes = await Note.find({ lead: req.params.leadId })
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.json({ notes });
  } catch (err) {
    next(err);
  }
});

// POST /api/notes
router.post(
  '/',
  [
    body('lead').notEmpty().withMessage('Lead ID is required'),
    body('content').trim().notEmpty().withMessage('Note content is required'),
    body('type')
      .optional()
      .isIn(['general', 'call', 'email', 'meeting', 'follow_up']),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      // Verify lead exists
      const lead = await Lead.findById(req.body.lead);
      if (!lead) {
        return res.status(404).json({ error: 'Lead not found.' });
      }

      const note = await Note.create({
        ...req.body,
        createdBy: req.user._id,
      });

      await note.populate('createdBy', 'name email');
      res.status(201).json({ note });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/notes/:id
router.patch(
  '/:id',
  [
    body('content').optional().trim().notEmpty(),
    body('type')
      .optional()
      .isIn(['general', 'call', 'email', 'meeting', 'follow_up']),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const note = await Note.findById(req.params.id);
      if (!note) {
        return res.status(404).json({ error: 'Note not found.' });
      }

      // Only the creator or admin can edit
      if (
        note.createdBy.toString() !== req.user._id.toString() &&
        req.user.role !== 'admin'
      ) {
        return res.status(403).json({ error: 'Not authorized to edit this note.' });
      }

      const updated = await Note.findByIdAndUpdate(
        req.params.id,
        { $set: req.body },
        { new: true, runValidators: true }
      ).populate('createdBy', 'name email');

      res.json({ note: updated });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/notes/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ error: 'Note not found.' });
    }

    if (
      note.createdBy.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ error: 'Not authorized to delete this note.' });
    }

    await note.deleteOne();
    res.json({ message: 'Note deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
