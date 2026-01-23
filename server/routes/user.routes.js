const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Story = require('../models/Story');

/**
 * GET /api/users
 * Get all users
 */
router.get('/', async (req, res) => {
  try {
    const users = await User.find()
      .select('-__v')
      .sort({ createdAt: -1 });
      
    res.json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

/**
 * GET /api/users/:id
 * Get user by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ 
        success: false,
        message: 'User not found' 
      });
    }
    
    const stories = await Story.find({ author: user._id })
      .sort({ createdAt: -1 })
      .limit(10);
    
    res.json({
      success: true,
      data: {
        user,
        stories
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

/**
 * POST /api/users
 * Create or update user
 */
router.post('/', async (req, res) => {
  try {
    const { uid, email, displayName, photoURL } = req.body;
    
    let user = await User.findOne({ uid });
    
    if (user) {
      user.displayName = displayName || user.displayName;
      user.photoURL = photoURL || user.photoURL;
      user.lastLogin = Date.now();
      await user.save();
      
      return res.json({
        success: true,
        message: 'User updated successfully',
        data: user
      });
    }
    
    user = new User({
      uid,
      email,
      displayName,
      photoURL
    });
    
    await user.save();
    
    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: user
    });
  } catch (error) {
    res.status(400).json({ 
      success: false,
      error: error.message 
    });
  }
});

module.exports = router;
