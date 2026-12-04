function protect(req, res, next) {
    if (!req.session || !req.session.user) {
        return res.status(401).json({ message: 'Authentication required. Please log in.' });
    }

    req.user = req.session.user;
    next();
}

function authorizeAdmin(req, res, next) {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Admin privileges required.' });
    }
    next();
}

module.exports = { protect, authorizeAdmin };