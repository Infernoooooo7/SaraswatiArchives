const mongoose = require('mongoose');

const storySchema = new mongoose.Schema({
  title: { 
    type: String, 
    required: true,
    trim: true
  },
  content: { 
    type: String, 
    required: true 
  },
  author: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User',
    required: true
  },
  category: { 
    type: String, 
    enum: ['folklore', 'tradition', 'song', 'dance', 'festival', 'ritual', 'craft', 'cuisine', 'other'],
    default: 'other'
  },
  language: { 
    type: String, 
    default: 'en' 
  },
  region: {
    type: String,
    trim: true
  },
  mediaFiles: [{
    type: { 
      type: String, 
      enum: ['image', 'audio', 'video'] 
    },
    url: String,
    fileName: String,
    uploadedAt: { type: Date, default: Date.now }
  }],
  transcription: {
    type: String,
    default: ''
  },
  translations: [{
    language: String,
    content: String,
    createdAt: { type: Date, default: Date.now }
  }],
  tags: [String],
  likes: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  }],
  views: {
    type: Number,
    default: 0
  },
  status: { 
    type: String, 
    enum: ['pending', 'approved', 'rejected'], 
    default: 'pending' 
  },
  moderatorNote: String,
  createdAt: { 
    type: Date, 
    default: Date.now 
  },
  updatedAt: { 
    type: Date, 
    default: Date.now 
  }
});

storySchema.pre('save', async function() {
  this.updatedAt = Date.now();
});

module.exports = mongoose.model('Story', storySchema);
