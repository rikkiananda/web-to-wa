const { forbidden } = require('../utils/response');

/**
 * Role-based access control middleware
 * @param  {...string} roles - Allowed roles ('admin', 'judge')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return forbidden(res, 'No user in request');
    }

    if (!roles.includes(req.user.role)) {
      return forbidden(res, 'You do not have permission to access this resource');
    }

    next();
  };
};

module.exports = { authorize };
