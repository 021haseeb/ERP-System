const MenuItem = require('../models/MenuItem');
const ActivityLog = require('../models/ActivityLog');

// @desc    Get all menu items
// @route   GET /api/menu
// @access  Private
const getMenuItems = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 25;
    const startIndex = (page - 1) * limit;

    // Build query
    let query = {};

    // Filter by category
    if (req.query.category) {
      query.category = req.query.category;
    }

    // Filter by availability
    if (req.query.isAvailable !== undefined) {
      query.isAvailable = req.query.isAvailable === 'true';
    }

    // Search by name
    if (req.query.search) {
      query.name = { $regex: req.query.search, $options: 'i' };
    }

    // Execute query
    const menuItems = await MenuItem.find(query)
      .sort({ category: 1, name: 1 })
      .limit(limit)
      .skip(startIndex);

    // Get total count
    const total = await MenuItem.countDocuments(query);

    // Pagination info
    const pagination = {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    };

    res.status(200).json({
      success: true,
      count: menuItems.length,
      pagination,
      data: menuItems
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single menu item
// @route   GET /api/menu/:id
// @access  Private
const getMenuItem = async (req, res, next) => {
  try {
    const menuItem = await MenuItem.findById(req.params.id);

    if (!menuItem) {
      return res.status(404).json({
        success: false,
        message: 'Menu item not found'
      });
    }

    res.status(200).json({
      success: true,
      data: menuItem
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create new menu item
// @route   POST /api/menu
// @access  Private/Admin/Manager
const createMenuItem = async (req, res, next) => {
  try {
    // Add user to req.body
    req.body.createdBy = req.user.id;

    const menuItem = await MenuItem.create(req.body);

    // Log activity
    await ActivityLog.create({
      user: req.user._id,
      action: 'create_menu_item',
      resource: 'menu_item',
      resourceId: menuItem._id,
      description: `${req.user.name} created menu item: ${menuItem.name}`,
      severity: 'medium'
    });

    res.status(201).json({
      success: true,
      data: menuItem
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update menu item
// @route   PUT /api/menu/:id
// @access  Private/Admin/Manager
const updateMenuItem = async (req, res, next) => {
  try {
    let menuItem = await MenuItem.findById(req.params.id);

    if (!menuItem) {
      return res.status(404).json({
        success: false,
        message: 'Menu item not found'
      });
    }

    // Update menu item
    menuItem = await MenuItem.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    // Log activity
    await ActivityLog.create({
      user: req.user._id,
      action: 'update_menu_item',
      resource: 'menu_item',
      resourceId: menuItem._id,
      description: `${req.user.name} updated menu item: ${menuItem.name}`,
      severity: 'medium'
    });

    res.status(200).json({
      success: true,
      data: menuItem
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete menu item
// @route   DELETE /api/menu/:id
// @access  Private/Admin/Manager
const deleteMenuItem = async (req, res, next) => {
  try {
    const menuItem = await MenuItem.findById(req.params.id);

    if (!menuItem) {
      return res.status(404).json({
        success: false,
        message: 'Menu item not found'
      });
    }

    await MenuItem.findByIdAndDelete(req.params.id);

    // Log activity
    await ActivityLog.create({
      user: req.user._id,
      action: 'delete_menu_item',
      resource: 'menu_item',
      resourceId: req.params.id,
      description: `${req.user.name} deleted menu item: ${menuItem.name}`,
      severity: 'high'
    });

    res.status(200).json({
      success: true,
      message: 'Menu item deleted successfully',
      data: {}
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get menu categories
// @route   GET /api/menu/categories
// @access  Private
const getMenuCategories = async (req, res, next) => {
  try {
    const categories = await MenuItem.distinct('category');

    res.status(200).json({
      success: true,
      data: categories
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Toggle menu item availability
// @route   PUT /api/menu/:id/toggle-availability
// @access  Private/Admin/Manager
const toggleAvailability = async (req, res, next) => {
  try {
    const menuItem = await MenuItem.findById(req.params.id);

    if (!menuItem) {
      return res.status(404).json({
        success: false,
        message: 'Menu item not found'
      });
    }

    menuItem.isAvailable = !menuItem.isAvailable;
    await menuItem.save();

    // Log activity
    await ActivityLog.create({
      user: req.user._id,
      action: 'update_menu_item',
      resource: 'menu_item',
      resourceId: menuItem._id,
      description: `${req.user.name} ${menuItem.isAvailable ? 'enabled' : 'disabled'} menu item: ${menuItem.name}`,
      severity: 'medium'
    });

    res.status(200).json({
      success: true,
      data: menuItem
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get menu items by category
// @route   GET /api/menu/category/:category
// @access  Private
const getMenuItemsByCategory = async (req, res, next) => {
  try {
    const menuItems = await MenuItem.find({
      category: req.params.category,
      isAvailable: true
    }).sort({ name: 1 });

    res.status(200).json({
      success: true,
      count: menuItems.length,
      data: menuItems
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Bulk update menu items
// @route   PUT /api/menu/bulk-update
// @access  Private/Admin/Manager
const bulkUpdateMenuItems = async (req, res, next) => {
  try {
    const { updates } = req.body;

    if (!Array.isArray(updates) || updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Updates array is required'
      });
    }

    const results = [];

    for (const update of updates) {
      const { id, ...updateData } = update;

      const menuItem = await MenuItem.findByIdAndUpdate(
        id,
        updateData,
        { new: true, runValidators: true }
      );

      if (menuItem) {
        results.push(menuItem);
      }
    }

    // Log activity
    await ActivityLog.create({
      user: req.user._id,
      action: 'bulk_update_menu_items',
      resource: 'menu_item',
      description: `${req.user.name} bulk updated ${results.length} menu items`,
      severity: 'medium'
    });

    res.status(200).json({
      success: true,
      count: results.length,
      data: results
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getMenuItems,
  getMenuItem,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  getMenuCategories,
  toggleAvailability,
  getMenuItemsByCategory,
  bulkUpdateMenuItems
};
