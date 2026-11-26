const Holiday = require('../models/Holiday');
const Announcement = require('../models/Announcement');

// GET /api/portal/holidays
const getHolidays = async (req, res, next) => {
  try {
    const holidays = await Holiday.find().sort({ date: 1 });
    res.json({ data: holidays });
  } catch (error) {
    next(error);
  }
};

// POST /api/portal/holidays (Admin & HR)
const createHoliday = async (req, res, next) => {
  try {
    const { name, date, type, description } = req.body;
    if (!name || !date) {
      return res.status(400).json({ message: 'Holiday name and date are required' });
    }
    const holiday = await Holiday.create({ name, date, type, description });
    res.status(201).json({ message: 'Holiday added', data: holiday });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/portal/holidays/:id (Admin & HR)
const deleteHoliday = async (req, res, next) => {
  try {
    await Holiday.findByIdAndDelete(req.params.id);
    res.json({ message: 'Holiday removed' });
  } catch (error) {
    next(error);
  }
};

// GET /api/portal/announcements
const getAnnouncements = async (req, res, next) => {
  try {
    const announcements = await Announcement.find()
      .populate('postedBy', 'name role')
      .sort({ isPinned: -1, createdAt: -1 })
      .limit(20);
    res.json({ data: announcements });
  } catch (error) {
    next(error);
  }
};

// POST /api/portal/announcements (Admin & HR)
const createAnnouncement = async (req, res, next) => {
  try {
    const { title, content, category, isPinned } = req.body;
    if (!title || !content) {
      return res.status(400).json({ message: 'Title and content are required' });
    }
    const announcement = await Announcement.create({
      title,
      content,
      category: category || 'General',
      postedBy: req.user._id,
      isPinned: Boolean(isPinned),
    });
    const populated = await Announcement.findById(announcement._id).populate('postedBy', 'name role');
    res.status(201).json({ message: 'Announcement posted', data: populated });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/portal/announcements/:id (Admin & HR)
const deleteAnnouncement = async (req, res, next) => {
  try {
    await Announcement.findByIdAndDelete(req.params.id);
    res.json({ message: 'Announcement deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getHolidays,
  createHoliday,
  deleteHoliday,
  getAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
};
