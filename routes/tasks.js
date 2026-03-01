const express = require('express');
const { body, validationResult } = require('express-validator');
const Task = require('../models/Task');
const { protect } = require('../middleware/auth');

const router = express.Router();

// All routes are protected
router.use(protect);

// @route   GET /api/tasks
// @desc    Get all tasks for the authenticated user
// @access  Private
router.get('/', async (req, res) => {
    try {
        const filter = { user: req.user._id };

        // Optional query filters (validated against allowed values)
        const validStatuses = ['pending', 'in-progress', 'completed'];
        const validPriorities = ['low', 'medium', 'high'];
        if (req.query.status && validStatuses.includes(req.query.status)) {
            filter.status = req.query.status;
        }
        if (req.query.priority && validPriorities.includes(req.query.priority)) {
            filter.priority = req.query.priority;
        }

        const tasks = await Task.find(filter).sort({ createdAt: -1 });
        res.json(tasks);
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// @route   POST /api/tasks
// @desc    Create a new task
// @access  Private
router.post(
    '/',
    [
        body('title').trim().notEmpty().withMessage('Title is required'),
        body('status')
            .optional()
            .isIn(['pending', 'in-progress', 'completed'])
            .withMessage('Invalid status'),
        body('priority')
            .optional()
            .isIn(['low', 'medium', 'high'])
            .withMessage('Invalid priority'),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ message: errors.array()[0].msg });
        }

        try {
            const { title, description, status, priority, dueDate } = req.body;

            const task = await Task.create({
                title,
                description,
                status,
                priority,
                dueDate: dueDate || null,
                user: req.user._id,
            });

            res.status(201).json(task);
        } catch (error) {
            res.status(500).json({ message: 'Server error' });
        }
    }
);

// @route   PUT /api/tasks/:id
// @desc    Update a task
// @access  Private
router.put(
    '/:id',
    [
        body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
        body('status')
            .optional()
            .isIn(['pending', 'in-progress', 'completed'])
            .withMessage('Invalid status'),
        body('priority')
            .optional()
            .isIn(['low', 'medium', 'high'])
            .withMessage('Invalid priority'),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ message: errors.array()[0].msg });
        }

        try {
            const task = await Task.findById(req.params.id);

            if (!task) {
                return res.status(404).json({ message: 'Task not found' });
            }

            // Ownership check
            if (task.user.toString() !== req.user._id.toString()) {
                return res.status(403).json({ message: 'Not authorized to update this task' });
            }

            const { title, description, status, priority, dueDate } = req.body;

            if (title !== undefined) task.title = title;
            if (description !== undefined) task.description = description;
            if (status !== undefined) task.status = status;
            if (priority !== undefined) task.priority = priority;
            if (dueDate !== undefined) task.dueDate = dueDate;

            const updatedTask = await task.save();
            res.json(updatedTask);
        } catch (error) {
            res.status(500).json({ message: 'Server error' });
        }
    }
);

// @route   DELETE /api/tasks/:id
// @desc    Delete a task
// @access  Private
router.delete('/:id', async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }

        // Ownership check
        if (task.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized to delete this task' });
        }

        await task.deleteOne();
        res.json({ message: 'Task deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
