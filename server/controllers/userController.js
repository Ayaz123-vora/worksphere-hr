const User = require('../models/User');

// GET /api/users (Admin only)
const getUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({ data: users });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/users/:id (Admin only)
const updateUser = async (req, res, next) => {
  try {
    const { role, isActive, name } = req.body;
    const targetUser = await User.findById(req.params.id);

    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent admin from deactivating themselves
    if (targetUser._id.toString() === req.user._id.toString() && isActive === false) {
      return res.status(400).json({ message: 'You cannot deactivate your own admin account' });
    }

    // Prevent HR from modifying admin accounts if ever reached
    if (req.user.role !== 'admin' && targetUser.role === 'admin') {
      return res.status(403).json({ message: 'Only administrators can modify admin accounts' });
    }

    if (name) targetUser.name = name;
    if (role && ['admin', 'hr', 'employee'].includes(role)) targetUser.role = role;
    if (typeof isActive === 'boolean') targetUser.isActive = isActive;

    await targetUser.save();
    res.json({
      message: 'User updated successfully',
      user: {
        id: targetUser._id,
        name: targetUser.name,
        email: targetUser.email,
        role: targetUser.role,
        isActive: targetUser.isActive,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getUsers, updateUser };
