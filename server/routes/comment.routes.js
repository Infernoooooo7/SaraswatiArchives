const express = require('express');
const router = express.Router();
const Comment = require('../models/Comment');

/**
 * GET /api/comments/story/:storyId
 * Get all comments for a story
 */
router.get('/story/:storyId', async (req, res) => {
  try {
    const comments = await Comment.find({ story: req.params.storyId })
      .populate('user', 'displayName photoURL')
      .sort({ createdAt: -1 });
      
    res.json({
      success: true,
      count: comments.length,
      data: comments
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

/**
 * POST /api/comments
 * Create new comment
 */
router.post('/', async (req, res) => {
  try {
    const { story, user, content } = req.body;
    
    // Validate required fields
    if (!story || !user || !content) {
      return res.status(400).json({
        success: false,
        error: 'story, user, and content are required'
      });
    }
    
    const comment = new Comment({
      story,
      user,
      content: content.trim()
    });
    
    await comment.save();
    await comment.populate('user', 'displayName photoURL');
    
    res.status(201).json({
      success: true,
      message: 'Comment posted successfully',
      data: comment
    });
  } catch (error) {
    console.error('Comment creation error:', error);
    res.status(400).json({ 
      success: false,
      error: error.message 
    });
  }
});

/**
 * DELETE /api/comments/:id
 * Delete comment
 */
router.delete('/:id', async (req, res) => {
  try {
    const comment = await Comment.findByIdAndDelete(req.params.id);
    
    if (!comment) {
      return res.status(404).json({ 
        success: false,
        message: 'Comment not found' 
      });
    }
    
    res.json({
      success: true,
      message: 'Comment deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

module.exports = router;
