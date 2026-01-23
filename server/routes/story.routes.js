const express = require('express');
const router = express.Router();
const Story = require('../models/Story');
const User = require('../models/User');
const { 
  translateContent, 
  enhanceStory, 
  generateTags,
  generateSummary 
} = require('../controllers/gemini.controller');

/**
 * GET /api/stories
 * Get all approved stories
 */
router.get('/', async (req, res) => {
  try {
    const { category, language, search } = req.query;
    let query = { status: 'approved' };
    
    if (category) {
      query.category = category;
    }
    
    if (language) {
      query.language = language;
    }
    
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } }
      ];
    }
    
    const stories = await Story.find(query)
      .populate('author', 'displayName photoURL email')
      .sort({ createdAt: -1 })
      .limit(50);
      
    res.json({
      success: true,
      count: stories.length,
      data: stories
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

/**
 * GET /api/stories/:id
 * Get single story by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const story = await Story.findById(req.params.id)
      .populate('author', 'displayName photoURL email bio');
      
    if (!story) {
      return res.status(404).json({ 
        success: false,
        message: 'Story not found' 
      });
    }
    
    story.views += 1;
    await story.save();
    
    res.json({
      success: true,
      data: story
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

/**
 * POST /api/stories
 * Create new story
 */
router.post('/', async (req, res) => {
  try {
    const storyData = req.body;
    const story = new Story(storyData);
    await story.save();
    
    await User.findByIdAndUpdate(story.author, {
      $inc: { storiesCount: 1 }
    });
    
    res.status(201).json({
      success: true,
      message: 'Story created successfully',
      data: story
    });
  } catch (error) {
    console.error('Story creation error:', error);
    res.status(400).json({ 
      success: false,
      error: error.message 
    });
  }
});

/**
 * POST /api/stories/:id/translate
 * Translate story to target language
 */
router.post('/:id/translate', async (req, res) => {
  try {
    const { targetLanguage } = req.body;
    
    if (!targetLanguage) {
      return res.status(400).json({ 
        success: false,
        message: 'Target language is required' 
      });
    }
    
    const story = await Story.findById(req.params.id);
    
    if (!story) {
      return res.status(404).json({ 
        success: false,
        message: 'Story not found' 
      });
    }
    
    const existingTranslation = story.translations.find(
      t => t.language === targetLanguage
    );
    
    if (existingTranslation) {
      return res.json({
        success: true,
        message: 'Translation already exists',
        data: { translation: existingTranslation.content }
      });
    }
    
    const translatedContent = await translateContent(story.content, targetLanguage);
    
    story.translations.push({ 
      language: targetLanguage, 
      content: translatedContent 
    });
    await story.save();
    
    res.json({
      success: true,
      message: 'Translation completed',
      data: { translation: translatedContent }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

/**
 * POST /api/stories/:id/like
 * Like or unlike a story
 */
router.post('/:id/like', async (req, res) => {
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({ 
        success: false,
        message: 'User ID is required' 
      });
    }
    
    const story = await Story.findById(req.params.id);
    
    if (!story) {
      return res.status(404).json({ 
        success: false,
        message: 'Story not found' 
      });
    }
    
    const likeIndex = story.likes.indexOf(userId);
    
    if (likeIndex > -1) {
      story.likes.splice(likeIndex, 1);
    } else {
      story.likes.push(userId);
    }
    
    await story.save();
    await story.populate('author', 'displayName photoURL email bio');
    
    return res.json({
      success: true,
      message: likeIndex > -1 ? 'Story unliked' : 'Story liked',
      data: story
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

module.exports = router;
