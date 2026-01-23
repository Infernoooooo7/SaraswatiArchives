const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

const translateContent = async (text, targetLanguage) => {
  try {
    const prompt = `Translate the following text to ${targetLanguage}. Provide only the translation without any additional commentary:\n\n${text}`;
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Translation error:', error);
    throw new Error('Translation failed');
  }
};

const enhanceStory = async (text) => {
  try {
    const prompt = `Enhance this cultural heritage story by making it more engaging while preserving its authenticity:\n\n${text}`;
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Enhancement error:', error);
    throw new Error('Story enhancement failed');
  }
};

const generateTags = async (text) => {
  try {
    const prompt = `Analyze this cultural heritage story and suggest exactly 5 relevant tags. Return only comma-separated tags:\n\n${text}`;
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const tagsText = response.text();
    const tags = tagsText.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
    return tags;
  } catch (error) {
    console.error('Tag generation error:', error);
    throw new Error('Tag generation failed');
  }
};

const generateSummary = async (text) => {
  try {
    const prompt = `Create a brief summary (2-3 sentences) of this story:\n\n${text}`;
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Summary generation error:', error);
    throw new Error('Summary generation failed');
  }
};

module.exports = { 
  translateContent, 
  enhanceStory, 
  generateTags,
  generateSummary
};
