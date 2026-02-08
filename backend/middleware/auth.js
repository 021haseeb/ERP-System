const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');

// Protect routes - Authentication middleware
exports.protect = async (req, res, next) => {
  try {
    let token;

    // Check for token in headers
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    // Check for token in cookies (if implemented)
    else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    // Make sure token exists
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to access this route'
      });
    }

    try {
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Get user from token
      const user = await User.findById(decoded.id);

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'No user found with this token'
        });
      }

      // Check if user is active
      if (!user.isActive) {
        return res.status(401).json({
          success: false,
          message: 'User account is deactivated'
        });
      }

      req.user = user;
      next();
    } catch (err) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to access this route'
      });
    }
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Server error during authentication'
    });
  }
};

// Grant access to specific roles
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `User role ${req.user.role} is not authorized to access this route`
      });
    }

    next();
  };
};

// Log user activities
exports.logActivity = (action, resource = null, resourceId = null, severity = 'low') => {
  return async (req, res, next) => {
    // Store original response methods
    const originalJson = res.json;
    const originalSend = res.send;
    const originalStatus = res.status;

    let responseData = null;
    let statusCode = 200;

    // Override response methods to capture response
    res.json = function(data) {
      responseData = data;
      return originalJson.call(this, data);
    };

    res.send = function(data) {
      responseData = data;
      return originalSend.call(this, data);
    };

    res.status = function(code) {
      statusCode = code;
      return originalStatus.call(this, code);
    };

    // After response is sent
    res.on('finish', async () => {
      try {
        if (req.user && statusCode >= 200 && statusCode < 400) {
          const description = generateActivityDescription(action, req, responseData);

          await ActivityLog.create({
            user: req.user._id,
            action,
            resource,
            resourceId,
            description,
            details: {
              method: req.method,
              url: req.originalUrl,
              body: sanitizeRequestBody(req.body),
              params: req.params,
              query: req.query
            },
            ipAddress: req.ip || req.connection.remoteAddress,
            userAgent: req.get('User-Agent'),
            severity
          });
        }
      } catch (error) {
        console.error('Error logging activity:', error);
      }
    });

    next();
  };
};

// Helper function to generate activity descriptions
function generateActivityDescription(action, req, responseData) {
  const userName = req.user ? req.user.name : 'Unknown User';

  switch (action) {
    case 'login':
      return `${userName} logged into the system`;
    case 'logout':
      return `${userName} logged out of the system`;
    case 'create_order':
      return `${userName} created a new order`;
    case 'update_order':
      return `${userName} updated order ${req.params.id || 'details'}`;
    case 'cancel_order':
      return `${userName} cancelled order ${req.params.id || ''}`;
    case 'create_menu_item':
      return `${userName} created a new menu item`;
    case 'update_menu_item':
      return `${userName} updated menu item ${req.params.id || ''}`;
    case 'delete_menu_item':
      return `${userName} deleted menu item ${req.params.id || ''}`;
    case 'create_inventory':
      return `${userName} added new inventory item`;
    case 'update_inventory':
      return `${userName} updated inventory item ${req.params.id || ''}`;
    case 'delete_inventory':
      return `${userName} deleted inventory item ${req.params.id || ''}`;
    case 'create_supplier':
      return `${userName} created a new supplier`;
    case 'update_supplier':
      return `${userName} updated supplier ${req.params.id || ''}`;
    case 'delete_supplier':
      return `${userName} deleted supplier ${req.params.id || ''}`;
    case 'create_employee':
      return `${userName} created a new employee record`;
    case 'update_employee':
      return `${userName} updated employee ${req.params.id || ''}`;
    case 'delete_employee':
      return `${userName} deleted employee ${req.params.id || ''}`;
    case 'create_customer':
      return `${userName} created a new customer record`;
    case 'update_customer':
      return `${userName} updated customer ${req.params.id || ''}`;
    case 'delete_customer':
      return `${userName} deleted customer ${req.params.id || ''}`;
    case 'create_expense':
      return `${userName} recorded a new expense`;
    case 'update_expense':
      return `${userName} updated expense ${req.params.id || ''}`;
    case 'delete_expense':
      return `${userName} deleted expense ${req.params.id || ''}`;
    case 'password_change':
      return `${userName} changed their password`;
    case 'profile_update':
      return `${userName} updated their profile`;
    case 'role_change':
      return `${userName} changed user role`;
    default:
      return `${userName} performed action: ${action}`;
  }
}

// Helper function to sanitize request body for logging
function sanitizeRequestBody(body) {
  if (!body || typeof body !== 'object') return body;

  const sanitized = { ...body };

  // Remove sensitive fields
  const sensitiveFields = ['password', 'confirmPassword', 'token', 'creditCard', 'cvv'];
  sensitiveFields.forEach(field => {
    if (sanitized[field]) {
      sanitized[field] = '[REDACTED]';
    }
  });

  return sanitized;
}

// Check if user owns resource or has admin role
exports.ownerOrAdmin = (resourceField = 'user') => {
  return (req, res, next) => {
    if (req.user.role === 'admin') {
      return next();
    }

    if (req.params.id && req[resourceField] && req[resourceField]._id.toString() === req.params.id) {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: 'Not authorized to access this resource'
    });
  };
};
